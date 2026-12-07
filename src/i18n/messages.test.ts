import { createTranslator } from "next-intl"
import { describe, expect, it } from "vitest"

import ar from "./messages/ar.json"
import de from "./messages/de.json"
import en from "./messages/en.json"
import es from "./messages/es.json"
import fr from "./messages/fr.json"
import ja from "./messages/ja.json"
import ko from "./messages/ko.json"
import pt from "./messages/pt.json"
import zhCN from "./messages/zh-CN.json"
import zhTW from "./messages/zh-TW.json"
import { getMessagesForLocale } from "./messages"

type MessageNode = string | { [key: string]: MessageNode }

function collectKeys(node: MessageNode, prefix = ""): string[] {
  if (typeof node === "string") {
    return [prefix]
  }
  const out: string[] = []
  for (const [key, value] of Object.entries(node)) {
    const next = prefix ? `${prefix}.${key}` : key
    out.push(...collectKeys(value, next))
  }
  return out
}

const reference = new Set(collectKeys(en as MessageNode))

// `en.json` is the source of truth. Any missing key in another locale fails
// the test with the exact dotted path, making translation gaps grep-able.
describe("i18n locale key parity vs en.json", () => {
  it.each([
    ["ar", ar],
    ["de", de],
    ["es", es],
    ["fr", fr],
    ["ja", ja],
    ["ko", ko],
    ["pt", pt],
    ["zh-CN", zhCN],
    ["zh-TW", zhTW],
  ] as const)("%s has the same key set as en", (locale, messages) => {
    const localeKeys = new Set(collectKeys(messages as MessageNode))
    // New feature copy ships in en/zh-CN only;
    // messages.ts provides its English fallback for the remaining locales.
    const missing = [...reference].filter(
      (k) =>
        !localeKeys.has(k) &&
        !(
          locale !== "zh-CN" &&
          (k.startsWith("MultiHost.") ||
            k.startsWith("Folder.cloneDialog.") ||
            k.startsWith("Folder.pdfPreview.") ||
            k.startsWith("BarkNotificationSettings.") ||
            k.startsWith("Folder.videoPreview.") ||
            k.startsWith("Machines.ssh.") ||
            k === "Academic.mcpTools" ||
            k === "Academic.mcpToolsHint" ||
            k === "Folder.chat.messageQueue.toolBoundaryHint" ||
            k === "Folder.chat.messageQueue.interruptAndSend" ||
            k === "Folder.chat.acpConnections.backendErrors.sessionLoadError")
        )
    )
    const extra = [...localeKeys].filter((k) => !reference.has(k))
    expect({ missing, extra }).toEqual({ missing: [], extra: [] })
  })
})

it("provides English multi-host controls in untranslated locales and Chinese controls in zh-CN", async () => {
  for (const locale of [
    "ar",
    "de",
    "es",
    "fr",
    "ja",
    "ko",
    "pt",
    "zh_tw",
  ] as const) {
    const messages = await getMessagesForLocale(locale)
    expect(messages.MultiHost).toEqual(en.MultiHost)
  }
  const chinese = await getMessagesForLocale("zh_cn")
  expect(chinese.MultiHost).toEqual(zhCN.MultiHost)
})

it("provides English Bark settings in untranslated locales and Chinese settings in zh-CN", async () => {
  const french = await getMessagesForLocale("fr")
  const t = createTranslator({ locale: "fr", messages: french as typeof en })
  expect(t("BarkNotificationSettings.title")).toBe(
    en.BarkNotificationSettings.title
  )
  expect(t("BarkNotificationSettings.sourceNameHint")).toBe(
    en.BarkNotificationSettings.sourceNameHint
  )
  expect(
    t("BarkNotificationSettings.phoneSubscription", { id: "12345678" })
  ).toBe("Phone device 12345678")
  const chinese = await getMessagesForLocale("zh_cn")
  const zh = createTranslator({
    locale: "zh-CN",
    messages: chinese as typeof en,
  })
  expect(zh("BarkNotificationSettings.title")).toBe(
    zhCN.BarkNotificationSettings.title
  )
})

it("provides English PDF controls in locales without a PDF translation", async () => {
  const messages = await getMessagesForLocale("fr")
  const t = createTranslator({ locale: "fr", messages: messages as typeof en })
  expect(t("Folder.pdfPreview.nextPage")).toBe("Next page")
  expect(t("Folder.pdfPreview.page", { page: 2 })).toBe("Page 2")
  expect(t("Folder.videoPreview.player", { name: "demo.mp4" })).toBe(
    "Video player: demo.mp4"
  )
  expect(t("Machines.ssh.privateKey")).toBe("Private key")
  expect(t("Academic.mcpTools")).toBe(en.Academic.mcpTools)
  expect(t("Academic.mcpToolsHint")).toBe(en.Academic.mcpToolsHint)
})

it("falls back for steering hints while preserving translated queue controls", async () => {
  const messages = await getMessagesForLocale("fr")
  const t = createTranslator({ locale: "fr", messages: messages as typeof en })
  expect(t("Folder.chat.messageQueue.toolBoundaryHint")).toBe(
    en.Folder.chat.messageQueue.toolBoundaryHint
  )
  expect(t("Folder.chat.messageQueue.interruptAndSend")).toBe(
    en.Folder.chat.messageQueue.interruptAndSend
  )
  expect(t("Folder.chat.messageQueue.addToQueue")).toBe(
    fr.Folder.chat.messageQueue.addToQueue
  )
  const chinese = await getMessagesForLocale("zh_cn")
  const zh = createTranslator({
    locale: "zh-CN",
    messages: chinese as typeof en,
  })
  expect(zh("Folder.chat.messageQueue.toolBoundaryHint")).toBe(
    zhCN.Folder.chat.messageQueue.toolBoundaryHint
  )
})

it("falls back for session load errors while preserving localized errors", async () => {
  const messages = await getMessagesForLocale("fr")
  const t = createTranslator({ locale: "fr", messages: messages as typeof en })
  const key = "Folder.chat.acpConnections.backendErrors.sessionLoadError"
  const values = { agent: "Codex", reason: "database disk image is malformed" }
  const english = createTranslator({ locale: "en", messages: en })
  expect(t(key, values)).toBe(english(key, values))
  expect(
    t("Folder.chat.acpConnections.backendErrors.processExited", values)
  ).toBe(
    fr.Folder.chat.acpConnections.backendErrors.processExited.replace(
      "{agent}",
      "Codex"
    )
  )
  const chinese = await getMessagesForLocale("zh_cn")
  const zh = createTranslator({
    locale: "zh-CN",
    messages: chinese as typeof en,
  })
  const expected = createTranslator({ locale: "zh-CN", messages: zhCN })
  expect(zh(key, values)).toBe(expected(key, values))
})

const ALL_LOCALES = [
  ["en", en],
  ["ar", ar],
  ["de", de],
  ["es", es],
  ["fr", fr],
  ["ja", ja],
  ["ko", ko],
  ["pt", pt],
  ["zh-CN", zhCN],
  ["zh-TW", zhTW],
] as const

// Every message goes through ICU MessageFormat, which reserves `<tag>`, `{`,
// `}` and `#`. A string like `<QODER_CONFIG_DIR>/settings.json` parses as an
// unclosed tag and falls back to rendering the KEY — visible in the UI as
// `qoder.configDescription`, and only in the one locale that has it.
//
// The check runs the real production path (`createTranslator`) rather than a
// regex, so it fails on exactly what users would see fail, and it fails with
// the dotted path so the offending string is grep-able.
describe("i18n messages are valid ICU", () => {
  it.each(ALL_LOCALES)("%s renders every message", (locale, messages) => {
    const broken: string[] = []
    const t = createTranslator({
      locale,
      messages: messages as Record<string, MessageNode>,
      onError: () => {},
      // A message that fails to parse reaches here with its own key; anything
      // that needs real ICU arguments renders as its key too, which is fine —
      // we only care that the parse itself succeeded.
      getMessageFallback: ({ key, error }) => {
        if (error?.code === "INVALID_MESSAGE") broken.push(key)
        return key
      },
    })
    for (const key of collectKeys(messages as MessageNode)) {
      // Placeholders are supplied loosely: an unknown-argument error is not an
      // ICU syntax problem, and `getMessageFallback` only records the syntax one.
      t(key as never, { count: 1, name: "x", value: "x" } as never)
    }
    expect(broken).toEqual([])
  })
})

// A task id inside an Arabic sentence: the `#` is a neutral character, so in
// a right-to-left line it attaches to the Arabic around it and is drawn after
// the id (`beecec7d#`). Isolated, the id reads as the one token it is.
describe("Arabic keeps a task id one left-to-right token", () => {
  const t = createTranslator({
    locale: "ar",
    messages: ar as Record<string, MessageNode>,
  })
  it.each([
    ["Folder.chat.activity.row.background", { id: "beecec7d" }, "#beecec7d"],
    [
      "Folder.chat.delegation.waitForResult",
      { task: "#14be49e7" },
      "#14be49e7",
    ],
    ["Folder.chat.delegation.cancelTask", { task: "#14be49e7" }, "#14be49e7"],
  ] as const)("%s", (key, values, id) => {
    expect(t(key as never, values as never)).toContain(`\u2066${id}\u2069`)
  })
})

it("keeps localized clone labels and fills in new clone messages from English", async () => {
  expect((await getMessagesForLocale("de")).Folder).toMatchObject({
    cloneDialog: {
      title: de.Folder.cloneDialog.title,
      openClone: en.Folder.cloneDialog.openClone,
    },
  })
})
