export function FullPageStatus({ text }: { text: string }) {
  return (
    <div className="grid min-h-full place-items-center px-6 py-16">
      <p className="text-sm text-muted">{text}</p>
    </div>
  );
}
