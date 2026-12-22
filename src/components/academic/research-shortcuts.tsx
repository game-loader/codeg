"use client"

import { Lock } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import type { ComposerInjectContent } from "@/components/chat/message-input"
import { useSkillNotEnabledToast } from "@/components/chat/use-skill-not-enabled-toast"
import { useBuiltInScience } from "@/hooks/use-built-in-science"
import { useEnabledSkillIds } from "@/hooks/use-enabled-skill-ids"
import { pickLocalized } from "@/lib/expert-presentation"
import { getScienceIcon } from "@/lib/science-presentation"
import type { AgentType } from "@/lib/types"

/** Paper drafts keep their research prompts even without the old welcome tabs. */
export function ResearchShortcuts({
  agentType,
  onSelect,
}: {
  agentType: AgentType | null
  onSelect: (content: ComposerInjectContent) => void
}) {
  const locale = useLocale()
  const t = useTranslations("Folder.chat.welcomePanel.quickActions.prompts")
  type PromptKey = Parameters<typeof t>[0]
  const science = useBuiltInScience()
  const { enabledIds, ready, supported } = useEnabledSkillIds(agentType)
  const notifyNotEnabled = useSkillNotEnabledToast(agentType)
  const actions = science.filter(({ metadata }) =>
    t.has(metadata.id as PromptKey)
  )
  if (!supported || !actions.length) return null

  return (
    <div className="flex flex-wrap justify-center gap-2">
      {actions.map(({ metadata }) => {
        const { id } = metadata
        const locked = agentType && ready && !enabledIds.has(id)
        const label = pickLocalized(metadata.display_name, locale) || id
        const Icon = locked ? Lock : getScienceIcon(metadata.icon)
        return (
          <button
            key={id}
            type="button"
            className="inline-flex items-center gap-1.5 rounded-4xl border bg-card/50 px-3 py-1.5 text-sm hover:bg-muted"
            title={pickLocalized(metadata.description, locale)}
            onClick={() => {
              if (locked) return notifyNotEnabled(label, "science")
              onSelect({ text: t(id as PromptKey), skill: { id, label } })
            }}
          >
            <Icon className="size-3.5 text-muted-foreground" aria-hidden />
            {label}
          </button>
        )
      })}
    </div>
  )
}
