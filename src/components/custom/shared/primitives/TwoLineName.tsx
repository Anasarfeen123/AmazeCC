/**
 * A menu button's name, one word on the first line and the rest under it, so
 * every row is the same height ("Hostel / Hub"). "&" and "/" stay with the
 * word before them.
 */
export default function TwoLineName({ name }: { name: string }) {
  const words = name.split(" ");
  if (words.length === 1) return <>{name}</>;
  const cut = words[1] === "&" || words[1] === "/" ? 2 : 1;
  return (
    <>
      {words.slice(0, cut).join(" ")} <br />
      {words.slice(cut).join(" ")}
    </>
  );
}
