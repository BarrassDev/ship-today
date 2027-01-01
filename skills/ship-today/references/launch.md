# Launch: brag video, then Product Hunt

The launch is the bet being asked of strangers (`references/validate.md`).
Write every field from `bet.claim`, have the counting in place before the
day, and take the first `ship-today signal` reading that evening.

## The video

Run the brag skill from the product repo. It reads the code, so the product
must be built first. Landscape is the default and suits Product Hunt; make a
vertical cut as well if the person wants it for social.

Product Hunt takes a video only as a public **YouTube** or **Loom** link, never
a file. The person uploads the mp4, then:

```
ship-today set launch.video <path>
ship-today set launch.videoUrl https://youtu.be/...
ship-today frames --count 4
```

`ship-today frames` pulls evenly spaced stills into `launch/frames/` for the gallery.
Look at them. Swap any that caught a transition for a screenshot of the live
site.

## Product Hunt

`ship-today launch-kit` writes `launch/producthunt.json`: the fields that come
straight from `ship.json`, and a short list of what is still yours to do.

Then, with the Product Hunt MCP:

1. **`get_launch_context`** with `url`, `name` and `description`. It returns
   the real field limits, the account's eligibility, and `product_candidates`.
   Use its limits, not remembered ones. Call it again with `topic` and
   `category` searches to get ids (three of each at most).
2. If it lists existing products, ask the person which this launch belongs to.
   Never guess.
3. **Write the maker's comment** with the person: why they built it, who it is
   for, what they want feedback on. Their voice, their approval. It is HTML
   (`<p>`, `<ul><li>`), not markdown.
4. **`start_launch`** with the url, the values, and one idempotency key you
   reuse on any retry. This creates a private draft. It schedules nothing.
5. **Images**: `prepare_launch_asset` once for the thumbnail (a square logo)
   and once per gallery frame, uploading each local file to the ticket URL it
   returns. Then `update_launch` with `thumbnailAssetId` and the ordered
   `galleryAssetIds`. Three or more gallery images.
6. `ship-today set launch.productHuntId <launch_id>`
7. **When to launch**: `suggest_launch_days`. Offer two or three days with the
   reasons and let the person choose.
8. **`schedule_launch`** without a token returns a preview. Show the person the
   date, the preview and the side effects. Only when they say yes, repeat the
   same call with the confirmation token.

Steps 1 to 6 are private and safe to do without asking. Step 8 is public and
is the person's decision, every time.

## Launch day

- `get_launch_day_timeline` for how the day is going.
- `list_comments` and `get_comment_thread` to follow the conversation. Draft
  replies for the person; they post them.
- Before the day: the live site passes `ship-today check`, a test purchase works, and
  the Supabase email sender is not the built-in one.
