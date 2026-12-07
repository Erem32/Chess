import { useLayoutEffect, useRef } from "react";

export default function ChatBox({ messages = [], onSend, getAuthorLabel, message, onMessageChange, isSending, error, onLoadOlder, onShowLatest, isOlderPage, canLoadOlder, isLoadingOlder, historyError, historyExhausted }) {
  const scrollRef = useRef(null);

  useLayoutEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const frameId = window.requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [messages]);

  function handleSubmit(event) {
    event.preventDefault();
    if (message.trim() && !isSending) onSend(message.trim());
  }

  return (
    <section className="panel chat-panel">
      <h2>Chat</h2>
      <div className="chat-history-controls">{(canLoadOlder || isOlderPage) && <div>
        {canLoadOlder && <button type="button" className="secondary-button" onClick={onLoadOlder} disabled={isLoadingOlder}>
          {isLoadingOlder ? "Loading..." : "Older messages"}
        </button>}
        {isOlderPage && <button type="button" className="secondary-button" onClick={onShowLatest}>Latest messages</button>}
      </div>}</div>
      <div className="chat-feedback-slot">{historyError && <p className="error" role="alert">{historyError}</p>}
      {historyExhausted && <p className="muted" role="status">No earlier messages.</p>}</div>
      <div className="panel-scroll chat-messages" ref={scrollRef}>
        {messages.length === 0 ? (
          <p className="muted">No messages yet.</p>
        ) : (
          messages.map((item, index) => (
            <p key={item.id ?? index}>
              {item.user_id && <span className="chat-author">{getAuthorLabel?.(item) ?? `#${item.user_id}`}: </span>}
              {item.message}
            </p>
          ))
        )}
      </div>
      <form onSubmit={handleSubmit} className="inline-form chat-form">
        <input aria-label="Chat message" value={message} onChange={(event) => onMessageChange(event.target.value)} placeholder="Message your opponent" disabled={isSending} />
        <button type="submit" disabled={isSending || !message.trim()}>{isSending ? "Sending..." : "Send"}</button>
      </form>
      <div className="chat-feedback-slot">{error && <p className="error" role="alert">{error}</p>}</div>
    </section>
  );
}
