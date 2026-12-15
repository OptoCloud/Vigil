//! A cap on the connections the status socket holds open at once.
//!
//! axum's `serve` accepts every connection and keeps it for as long as the peer does: it sets no
//! header timeout and counts nothing, and the `api.max_clients` limits in `server.rs` count
//! requests and event streams, which a connection that never sends a request is neither of. A
//! local process with access to the socket could otherwise hold connections until the root
//! daemon ran out of file descriptors, which the control loop needs to read sensors and drive
//! fans. Here each accepted connection holds a permit until it is dropped, and one past the cap
//! is closed as soon as it is accepted, so the peer sees it end at once rather than hang.
//!
//! What this does not do is stop one consumer holding every slot: whoever can do that can already
//! hold every event stream. It keeps what the socket can cost the daemon bounded.

use std::io;
use std::pin::Pin;
use std::sync::Arc;
use std::task::{Context, Poll};
use tokio::io::{AsyncRead, AsyncWrite, ReadBuf};
use tokio::sync::{OwnedSemaphorePermit, Semaphore};
use tracing::warn;

/// A connection carries at most one request being answered or one event stream at a time, and
/// `api.max_clients` caps each of those. A connection per one of each is what a well-behaved set
/// of consumers can use at most, so a cap below it would refuse one of them.
pub const CONNECTIONS_PER_CLIENT: usize = 2;

/// A listener that hands out at most `cap` connections at a time.
pub struct Capped<L> {
    inner: L,
    permits: Arc<Semaphore>,
    /// Logged once a run: a consumer stuck in a reconnect loop would otherwise fill the journal.
    warned: bool,
}

impl<L> Capped<L> {
    pub fn new(inner: L, cap: usize) -> Self {
        Self { inner, permits: Arc::new(Semaphore::new(cap)), warned: false }
    }
}

impl<L: axum::serve::Listener> axum::serve::Listener for Capped<L> {
    type Io = Counted<L::Io>;
    type Addr = L::Addr;

    async fn accept(&mut self) -> (Self::Io, Self::Addr) {
        loop {
            let (io, address) = self.inner.accept().await;
            match Arc::clone(&self.permits).try_acquire_owned() {
                Ok(permit) => return (Counted { io, _permit: permit }, address),
                // Dropped here, which closes it.
                Err(_) => {
                    if !std::mem::replace(&mut self.warned, true) {
                        warn!("the status API refused a connection: every connection it allows is open");
                    }
                }
            }
        }
    }

    fn local_addr(&self) -> io::Result<Self::Addr> {
        self.inner.local_addr()
    }
}

/// A connection that gives its permit back when it is dropped. Everything else is the inner
/// stream's.
pub struct Counted<Io> {
    io: Io,
    _permit: OwnedSemaphorePermit,
}

impl<Io: AsyncRead + Unpin> AsyncRead for Counted<Io> {
    fn poll_read(mut self: Pin<&mut Self>, context: &mut Context<'_>, buffer: &mut ReadBuf<'_>) -> Poll<io::Result<()>> {
        Pin::new(&mut self.io).poll_read(context, buffer)
    }
}

impl<Io: AsyncWrite + Unpin> AsyncWrite for Counted<Io> {
    fn poll_write(mut self: Pin<&mut Self>, context: &mut Context<'_>, buffer: &[u8]) -> Poll<io::Result<usize>> {
        Pin::new(&mut self.io).poll_write(context, buffer)
    }

    fn poll_write_vectored(mut self: Pin<&mut Self>, context: &mut Context<'_>, buffers: &[io::IoSlice<'_>]) -> Poll<io::Result<usize>> {
        Pin::new(&mut self.io).poll_write_vectored(context, buffers)
    }

    fn is_write_vectored(&self) -> bool {
        self.io.is_write_vectored()
    }

    fn poll_flush(mut self: Pin<&mut Self>, context: &mut Context<'_>) -> Poll<io::Result<()>> {
        Pin::new(&mut self.io).poll_flush(context)
    }

    fn poll_shutdown(mut self: Pin<&mut Self>, context: &mut Context<'_>) -> Poll<io::Result<()>> {
        Pin::new(&mut self.io).poll_shutdown(context)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::serve::Listener;
    use tokio::io::{AsyncReadExt, AsyncWriteExt};
    use tokio::net::{UnixListener, UnixStream};

    fn socket_path(name: &str) -> std::path::PathBuf {
        let path = std::env::temp_dir().join(format!("vigild-{name}-{}.sock", std::process::id()));
        let _ = std::fs::remove_file(&path);
        path
    }

    #[tokio::test]
    async fn a_connection_past_the_cap_is_closed_and_its_slot_comes_back_when_one_ends() {
        let path = socket_path("capped");
        let mut listener = Capped::new(UnixListener::bind(&path).unwrap(), 1);

        let _held = UnixStream::connect(&path).await.unwrap();
        let (first, _) = listener.accept().await;

        // Past the cap: accepted only to be closed, so the peer reads the end at once.
        let mut refused = UnixStream::connect(&path).await.unwrap();
        let accepting = tokio::spawn(async move { listener.accept().await.0 });
        let mut byte = [0u8; 1];
        assert_eq!(refused.read(&mut byte).await.unwrap(), 0);

        // The held connection ends; the next one is served.
        drop(first);
        let mut next = UnixStream::connect(&path).await.unwrap();
        let mut served = accepting.await.unwrap();
        next.write_all(b"x").await.unwrap();
        assert_eq!(served.read(&mut byte).await.unwrap(), 1);

        let _ = std::fs::remove_file(&path);
    }
}
