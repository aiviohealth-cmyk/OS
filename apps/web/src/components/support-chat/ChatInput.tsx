import { useState } from "react";

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  error: Error | null;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading, error }) => {
  const [message, setMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !isLoading) {
      onSendMessage(message);
      setMessage("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex p-4 border-t">
      <input
        type="text"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Type your message..."
        className="flex-1 border border-gray-300 rounded-l-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--color-info)] disabled:opacity-50"
        aria-label="Type your message"
        disabled={isLoading}
      />
      <button
        type="submit"
        disabled={!message.trim() || isLoading}
        className="rounded-l-none bg-[var(--brand-ink)] text-white px-4 py-2 hover:bg-[var(--brand-slate)] disabled:opacity-50"
        aria-label="Send message"
      >
        <svg
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571v-3.197l.894.893a1 1 0 001.414-1.414l-1-1a1 1 0 00-1.414 0l-1 1v-3.197a1 1 0 00-1.414 0l-1 1a1 1 0 001.414 1.414l.894-.893v3.197a1 1 0 00.894.997l5 1.428a1 1 0 001.169-1.409l-7-14z" />
        </svg>
      </button>
      {error && (
        <div className="ml-2 text-red-500 text-sm" role="alert">
          {error.message}
        </div>
      )}
    </form>
  );
};
