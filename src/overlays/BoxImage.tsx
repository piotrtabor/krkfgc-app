/**
 * A box image from the library, drawn in the frame of the built-in box it
 * replaces, so names and scores stay where they are. `contain` keeps its
 * shape: an SVG in an `<img>` keeps it anyway, so every format behaves the
 * same (issue 10, Decisions).
 */
export function BoxImage({ url, testId }: { url: string; testId: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a library URL, versioned for caching (L4)
    <img
      data-testid={testId}
      src={url}
      alt=""
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'contain',
      }}
    />
  )
}
