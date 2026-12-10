import { classifyIntent, type ClassifiedIntent } from "./intent-classifier.ts";

export type AssistantIntent = ClassifiedIntent["intent"];

export type AssistantAction = {
  type: "open_url";
  app: string;
  url: string;
};

export type CommandInterpretation = {
  intent: AssistantIntent;
  confidence: number;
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

const APP_REQUEST =
  /^\s*(?:(?:please|can you|could you|would you)\s+)*(?:open|launch|start|go to|navigate to|take me to)\s+(?:up\s+)?(?:(?:the|my)\s+)?(.+?)(?:\s+(?:app|application|for me|please|in a new tab|right now|now))?[.!?]*$/i;

function normalizeAppName(value: string): string {
  return value
    .toLocaleLowerCase("en-US")
    .replace(/[.!?]+$/g, "")
    .replace(/\s+(?:in\s+(?:a\s+)?new\s+tab|for me|please)$/i, "")
    .replace(/\s+(?:app|application)$/i, "")
    .replace(/^(?:the|my|an|a)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function getCurrentTime(
  options: { locale?: string; timeZone?: string; now?: Date } = {},
): string {
  const { locale = "en-US", timeZone = "UTC", now = new Date() } = options;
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

  const safeDate = Number.isNaN(now.getTime()) ? new Date() : now;
  return new Intl.DateTimeFormat(safeLocale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: safeTimeZone,
    timeZoneName: "short",
  }).format(safeDate);
}

export function interpretCommand(
  command: string,
  options: { locale?: string; timeZone?: string; now?: Date } = {},
): CommandInterpretation {
  const classification = classifyIntent(command);
  const { intent, confidence } = classification;

  if (intent === "check_time") {
    const time = getCurrentTime(options);

    return {
      intent,
      confidence,
      response: `It is ${time}.`,
      action: null,
    };
  }

  if (intent === "open_app") {
    const match = command.match(APP_REQUEST);
    const requestedApp = match?.[1] ? normalizeAppName(match[1]) : "";
    const app = WEB_APPS.find((candidate) =>
      candidate.aliases.some((alias) => normalizeAppName(alias) === requestedApp),
    );

    if (app) {
      return {
        intent,
        confidence,
        response: `Opening ${app.name} in a new tab.`,
        action: { type: "open_url", app: app.name, url: app.url },
      };
    }

    return {
      intent,
      confidence,
      response:
        `I can't launch ${requestedApp || "that app"} on your device from a browser. ` +
        "I can open YouTube, Gmail, Calendar, Maps, Spotify, Notion, GitHub, or Calculator.",
      action: null,
    };
  }

  if (intent === "help") {
    return {
      intent,
      confidence,
      response:
        "I can tell you the current time or open an approved web app: YouTube, Gmail, Calendar, Maps, Spotify, Notion, GitHub, or Calculator.",
      action: null,
    };
  }

  return {
    intent: "unknown",
    confidence,
    response:
      "I didn't recognize that command. Try asking for the time or asking me to open an approved web app.",
    action: null,
  };
}
