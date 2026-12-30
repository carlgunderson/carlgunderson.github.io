// Favicon served same-origin by the Worker; hidden if the source has none.
export const SourceLogo = ({ id }: { id: string }) => (
  <img
    className="source-logo"
    src={`/api/logo/${id}`}
    alt=""
    width={16}
    height={16}
    loading="lazy"
    decoding="async"
    onError={e => e.currentTarget.remove()}
  />
)
