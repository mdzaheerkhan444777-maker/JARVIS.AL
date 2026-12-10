export type AssistantIntent = "check_time" | "open_app" | "help" | "unknown";

export type AssistantAction = {
  type: "open_url";
  app: string;
  url: string;
};

export type CommandInterpretation = {
  intent: AssistantIntent;
  response: string;
  action: AssistantAction | null;
};

type WebApp = {
  name: string;
  aliases: string[];
  url: string;
};

// Only these fixed destinations can be returned to the browser. Arbitrary URLs
// from spoken text are never opened or executed.
const WEB_APPS: WebApp[] = [
  {
    name: "YouTube",
    aliases: ["youtube", "you tube"],
    url: "https://www.youtube.com/",
  },
  {
    name: "Gmail",
    aliases: ["gmail", "google mail"],
    url: "https://mail.google.com/",
  },
  {
    name: "Google Calendar",
    aliases: ["calendar", "google calendar"],
    url: "https://calendar.google.com/",
  },
  {
    name: "Google Maps",
    aliases: ["maps", "google maps"],
    url: "https://maps.google.com/",
  },
  {
    name: "Spotify",
    aliases: ["spotify"],
    url: "https://open.spotify.com/",
  },
  {
    name: "Notion",
    aliases: ["notion"],
    url: "https://www.notion.so/",
  },
  {
    name: "GitHub",
    aliases: ["github", "git hub"],
    url: "https://github.com/",
  },
  {
    name: "Calculator",
    aliases: ["calculator", "calc"],
    url: "https://www.google.com/search?q=calculator",
  },
];

const TIME_REQUEST =
  /\b(?:what(?:'s| is)?\s+the\s+time|what\s+time\s+is\s+it|tell\s+me\s+(?:the\s+)?time|check\s+(?:the\s+)?time|current\s+time|time\s+now|give\s+me\s+(?:the\s+)?time)\b/i;
const OPEN_REQUEST =
  /\b(?:open|launch|start)\s+(?:up\s+)?(?:the\s+)?(.+?)(?:\s+(?:app|for me|please))?[.!?]*$/i;

function normalizeAppName(value: string): string {
  return value
    .toLocaleLowerCase("en-US")
    .replace(/[.!?]+$/g, "")
    .replace(/\s+(?:in\s+(?:a\s+)?new\s+tab|for me|please)$/i, "")
    .replace(/\s+app$/i, "")
    .replace(/^(?:the|my)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatTime(locale: string, timeZone: string, now: Date): string {
  let safeLocale = "en-US";
  let safeTimeZone = "UTC";

  try {
    if (locale.length <= 35) {
      safeLocale = new Intl.DateTimeFormat(locale).resolvedOptions().locale;
    }
  } catch {
    // Fall back to a known locale for invalid browser-provided values.
  }

  try {
    if (timeZone.length <= 64) {
      new Intl.DateTimeFormat("en-US", { timeZone });
      safeTimeZone = timeZone;
    }
  } catch {
    // Fall back to UTC for invalid browser-provided values.
  }

  return new Intl.DateTimeFormat(safeLocale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: safeTimeZone,
    timeZoneName: "short",
  }).format(now);
}

export function interpretCommand(
  command: string,
  options: { locale?: string; timeZone?: string; now?: Date } = {},
): CommandInterpretation {
  const text = command.trim();

  if (
    TIME_REQUEST.test(text) ||
    /^(?:time|clock)[.!?]*$/i.test(text)
  ) {
    const locale = options.locale ?? "en-US";
    const timeZone = options.timeZone ?? "UTC";
    const time = formatTime(locale, timeZone, options.now ?? new Date());

    return {
      intent: "check_time",
      response: `It is ${time}.`,
      action: null,
    };
  }

  const openMatch = text.match(OPEN_REQUEST);
  if (openMatch?.[1]) {
    const requestedApp = normalizeAppName(openMatch[1]);
    const app = WEB_APPS.find((candidate) =>
      candidate.aliases.some((alias) => normalizeAppName(alias) === requestedApp),
    );

    if (app) {
      return {
        intent: "open_app",
        response: `${app.name} is ready. Use the button below to open it in a new tab.`,
        action: { type: "open_url", app: app.name, url: app.url },
      };
    }

    return {
      intent: "open_app",
      response:
        `I can't launch ${requestedApp || "that app"} on your device from a browser. ` +
        "I can open YouTube, Gmail, Calendar, Maps, Spotify, Notion, GitHub, or Calculator.",
      action: null,
    };
  }

  if (/\b(?:help|what can you do|available commands)\b/i.test(text)) {
    return {
      intent: "help",
      response:
        "I can tell you the current time or open an approved web app: YouTube, Gmail, Calendar, Maps, Spotify, Notion, GitHub, or Calculator.",
      action: null,
    };
  }

  return {
    intent: "unknown",
    response:
      "I didn't recognize that command. Try asking for the time or asking me to open an approved web app.",
    action: null,
  };
}
