type Release = { version: string; notes: { title: string; text: string }[] };

// The app's own, newest first. The web app has its own list
export const RELEASES: [Release, ...Release[]] = [
  {
    version: "1.0",
    notes: [
      {
        title: "your buckets on your phone",
        text: "add, tick and edit items with no connection too. they're sent when you're back online.",
      },
      {
        title: "reminders on this phone",
        text: "turn them on in tweaks › reminders.",
      },
      {
        title: "swipe instead of tapping",
        text: "swipe an item right to move its date. swipe in from the left edge to open tweaks.",
      },
      {
        title: "tell us anything",
        text: "something broke, or something you'd like? it's in tweaks › feedback.",
      },
    ],
  },
];
export const LATEST_RELEASE = RELEASES[0].version;
export const SEEN_RELEASE_KEY = "seenRelease";
// Every version in full, mostly about the web app and the server
export const CHANGELOG_URL = "https://github.com/heycapy/heycapy/blob/main/CHANGELOG.md";
