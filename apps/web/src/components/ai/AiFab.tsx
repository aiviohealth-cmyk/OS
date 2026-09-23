"use client";

import { AtmenderRing } from "@/components/atoms/AtmenderRing/AtmenderRing";
import { useAiChat } from "./AiChatContext";

export function AiFab() {
  const { openChat } = useAiChat();

  return (
    <div className="hidden md:block">
      <div className="fixed bottom-6 right-6 z-50">
        <AtmenderRing size="lg" onClick={openChat} />
      </div>
    </div>
  );
}
