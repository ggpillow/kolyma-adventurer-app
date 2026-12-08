const PATTERN =
  `url('data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"%3E%3Cg fill="none" stroke="%23cfe3e0" stroke-width="1"%3E%3Cpath d="M0 24h96M0 72h96"/%3E%3Cpath d="M16 48l8-8 8 8-8 8z"/%3E%3Ccircle cx="48" cy="48" r="7"/%3E%3Cpath d="M72 48l6-6 6 6-6 6z"/%3E%3Cpath d="M40 12l8 8-8 8-8-8z"/%3E%3Cpath d="M56 84l8-8 8 8-8 8z"/%3E%3C/g%3E%3C/svg%3E')`

export function Ornament() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10"
      style={{ backgroundImage: PATTERN, backgroundSize: "96px 96px", opacity: 0.045 }}
    />
  )
}