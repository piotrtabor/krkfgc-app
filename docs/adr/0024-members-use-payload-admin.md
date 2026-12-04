# Members manage the library and themes in Payload's admin panel

Payload's admin panel at `/admin` is the place to manage library items (games, logos, marquee images, box images) and the theme list. It already provides the forms, uploads and lists these need. Collection access rules decide what each role sees. The Members collection is visible only to admins. We build our own pages only where Payload's admin doesn't fit: login, the room list, customization (theme fields, load and save theme) and the dashboard.

## Considered Options

- **Custom library pages, with `/admin` for admins only.** Rejected: they would rebuild generic forms and uploads that Payload already provides.
