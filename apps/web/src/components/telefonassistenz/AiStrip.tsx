export function AiStrip({ className = "" }: { className?: string }) {
  return (
    <span
      className={`flex-none w-[3px] h-[18px] rounded-[2px] ${className}`}
      style={{
        background:
          "linear-gradient(180deg, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)",
        opacity: 0.6,
      }}
      aria-hidden="true"
    />
  );
}

export function AiStripFill({ className = "" }: { className?: string }) {
  return (
    <span
      className={`flex-none w-[3px] self-stretch rounded-[2px] ${className}`}
      style={{
        background:
          "linear-gradient(180deg, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)",
        opacity: 0.6,
      }}
      aria-hidden="true"
    />
  );
}
