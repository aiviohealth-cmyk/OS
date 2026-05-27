import { apiClient } from "@/lib/api/client";
import * as Dialog from "@radix-ui/react-dialog";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ChatInput } from "./ChatInput";
import { ChatMessages, type Message } from "./ChatMessages";

interface ChatDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ChatResponse {
  message: string;
  sessionId: string;
}

export const ChatDialog: React.FC<ChatDialogProps> = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: messages is the intended trigger for auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessageMutation = useMutation<
    ChatResponse,
    Error,
    { message: string; sessionId: string | null }
  >({
    mutationFn: async ({ message, sessionId }) => {
      const response = await apiClient.post<ChatResponse>("/api/v1/support/chat", {
        message,
        sessionId,
      });
      return response;
    },
    onSuccess: (data) => {
      if (data.sessionId && !sessionId) {
        setSessionId(data.sessionId);
      }

      const supportMessage: Message = {
        id: `support-${Date.now()}`,
        content: data.message,
        sender: "support",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, supportMessage]);
      setError(null);
    },
    onError: (err) => {
      setError(err);
      if (err.message.includes("429")) {
        setError(new Error("Bitte warte kurz, du hast das Nachrichtenlimit erreicht"));
      }
    },
  });

  const handleSendMessage = (content: string) => {
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      content,
      sender: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    sendMessageMutation.mutate({ message: content, sessionId });
  };

  useEffect(() => {
    if (!isOpen) {
      setMessages([]);
      setSessionId(null);
      setError(null);
    }
  }, [isOpen]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose} />
        <Dialog.Content
          className="fixed bottom-4 right-4 w-full max-w-md mx-4 bg-white rounded-lg shadow-xl flex flex-col h-96 z-50"
          aria-describedby="chat-support-description"
        >
          <div className="flex items-center justify-between p-4 border-b">
            <Dialog.Title className="text-lg font-semibold">Support Chat</Dialog.Title>
            <Dialog.Description id="chat-support-description" className="sr-only">
              Chat with our support team
            </Dialog.Description>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="p-1 rounded hover:bg-gray-100"
            >
              <svg
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <ChatMessages messages={messages} />

          <ChatInput
            onSendMessage={handleSendMessage}
            isLoading={sendMessageMutation.isPending}
            error={error}
          />
          <div ref={messagesEndRef} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
