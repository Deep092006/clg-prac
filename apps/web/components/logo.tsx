// placepath logo tile: navy tile, three ascending steps, white name
// same tile as the figma design system
export function Logo() {
  return (
    <span
      className="inline-flex h-10 items-center gap-2 rounded-xl px-3 sm:h-12 sm:gap-2.5 sm:px-4"
      style={{ background: "#123361" }}
    >
      <span className="flex items-end gap-[3px]" aria-hidden>
        <span className="w-[4px] rounded-[2px] bg-white" style={{ height: 8 }} />
        <span
          className="w-[4px] rounded-[2px]"
          style={{ height: 13, background: "#058c85" }}
        />
        <span
          className="w-[4px] rounded-[2px]"
          style={{ height: 18, background: "#f59e1a" }}
        />
      </span>
      <span className="text-[16px] font-bold text-white sm:text-[19px]">PlacePath</span>
    </span>
  );
}
