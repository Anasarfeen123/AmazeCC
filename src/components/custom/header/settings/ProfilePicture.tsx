/** A person's photo if there is one to show, otherwise their initials. */
export default function ProfilePicture({
  name,
  photo,
  alt = "You",
  large = false,
}: {
  name: string;
  photo?: string;
  alt?: string;
  large?: boolean;
}) {
  const size = large ? "h-24 w-20 rounded-[12px] text-3xl" : "h-14 w-14 rounded-[12px] text-xl";
  if (photo) {
    return (
      <img
        src={photo}
        alt={alt}
        decoding="async"
        data-private="identity"
        className={`${size} shrink-0 border-2 border-border-ink object-cover`}
      />
    );
  }
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
  return (
    <span
      aria-hidden
      className={`${size} flex shrink-0 items-center justify-center border-2 border-border-ink bg-ochre font-display font-bold text-obsidian`}
    >
      {initials || "ST"}
    </span>
  );
}
