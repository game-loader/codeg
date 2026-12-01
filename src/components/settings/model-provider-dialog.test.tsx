import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { NextIntlClientProvider } from "next-intl"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { BackendClientProvider } from "@/contexts/backend-client-context"
import enMessages from "@/i18n/messages/en.json"
import {
  createModelProvider,
  listProviderModels,
  updateModelProvider,
} from "@/lib/api"
import { createBackendClient } from "@/lib/backend/client"
import type { Transport } from "@/lib/transport"
import type { ModelProviderInfo } from "@/lib/types"

import { ModelProviderDialog, endpointsOf } from "./model-provider-dialog"

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    createModelProvider: vi.fn(),
    updateModelProvider: vi.fn(),
    listProviderModels: vi.fn(),
  }
})

function renderDialog(
  provider: ModelProviderInfo | null = null,
  client?: ReturnType<typeof createBackendClient>
) {
  const onSaved = vi.fn()
  const onOpenChange = vi.fn()
  const dialog = (
    <ModelProviderDialog
      provider={provider}
      open
      onOpenChange={onOpenChange}
      onSaved={onSaved}
    />
  )
  render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      {client ? (
        <BackendClientProvider client={client}>{dialog}</BackendClientProvider>
      ) : (
        dialog
      )}
    </NextIntlClientProvider>
  )
  return { onSaved, onOpenChange }
}

describe("ModelProviderDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("fills a preset's endpoints and creates the provider with them", async () => {
    vi.mocked(createModelProvider).mockResolvedValue(
      {} as unknown as ModelProviderInfo
    )
    const user = userEvent.setup()
    const { onSaved } = renderDialog()

    await user.click(screen.getByRole("combobox", { name: "Template" }))
    await user.click(
      within(await screen.findByRole("listbox")).getByRole("option", {
        name: "DeepSeek",
      })
    )
    expect(screen.getByLabelText("Name")).toHaveValue("DeepSeek")
    expect(
      screen.getByDisplayValue("https://api.deepseek.com/anthropic")
    ).toBeVisible()
    // Each format says who can use it.
    expect(
      screen.getByText("Usable by: Claude Code, DeepSeek Harness")
    ).toBeVisible()

    await user.type(screen.getByLabelText("API Key"), "sk-ds")
    await user.click(screen.getByRole("button", { name: "Create" }))

    await waitFor(() => expect(createModelProvider).toHaveBeenCalledTimes(1))
    expect(createModelProvider).toHaveBeenCalledWith({
      name: "DeepSeek",
      apiKey: "sk-ds",
      endpoints: [
        {
          protocol: "anthropic_messages",
          baseUrl: "https://api.deepseek.com/anthropic",
        },
        { protocol: "openai_chat", baseUrl: "https://api.deepseek.com/v1" },
      ],
      models: [],
      presetId: "deepseek",
    })
    expect(onSaved).toHaveBeenCalled()
  })

  it("refuses a provider without an endpoint URL", async () => {
    const user = userEvent.setup()
    renderDialog()
    await user.type(screen.getByLabelText("Name"), "Relay")
    await user.type(screen.getByLabelText("API Key"), "sk")
    await user.click(screen.getByRole("button", { name: "Create" }))
    expect(
      await screen.findByText(
        "At least one endpoint with a base URL is required."
      )
    ).toBeVisible()
    expect(createModelProvider).not.toHaveBeenCalled()
  })

  it("names the agents bound through an endpoint the edit would remove", async () => {
    vi.mocked(updateModelProvider).mockRejectedValue(
      new Error("PROVIDER_ENDPOINT_IN_USE:claude_code")
    )
    const user = userEvent.setup()
    renderDialog({
      id: 3,
      name: "GW",
      api_key: "sk",
      api_key_masked: "",
      endpoints: [{ protocol: "anthropic_messages", baseUrl: "https://gw" }],
      models: [{ id: "glm-5.2" }],
      preset_id: null,
      bound_agents: [
        { agentType: "claude_code", protocol: "anthropic_messages" },
      ],
      created_at: "",
      updated_at: "",
    })
    expect(screen.getByText("glm-5.2")).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect(
      await screen.findByText(
        "After this change claude_code would have no message format it can use on this provider. Bind it to another provider in its settings first."
      )
    ).toBeVisible()
    expect(updateModelProvider).toHaveBeenCalledWith({
      id: 3,
      name: "GW",
      apiKey: "sk",
      endpoints: [{ protocol: "anthropic_messages", baseUrl: "https://gw" }],
      models: [{ id: "glm-5.2" }],
      presetId: "",
    })
  })

  it("drops empty endpoint rows and trims the rest", () => {
    expect(
      endpointsOf([
        { protocol: "gemini", baseUrl: "  " },
        { protocol: "openai_chat", baseUrl: " https://x/v1 " },
      ])
    ).toEqual([{ protocol: "openai_chat", baseUrl: "https://x/v1" }])
  })

  it("lists and edits a saved provider on the host that owns it", async () => {
    const provider: ModelProviderInfo = {
      id: 3,
      name: "Remote gateway",
      api_key: "test-key",
      api_key_masked: "",
      endpoints: [{ protocol: "gemini", baseUrl: "https://gateway.test" }],
      models: [],
      preset_id: null,
      bound_agents: [],
      created_at: "",
      updated_at: "",
    }
    const call = vi.fn<(command: string, args?: unknown) => Promise<unknown>>(
      async (command) => {
        if (command === "list_provider_models") {
          return {
            url: "https://gateway.test",
            models: [{ id: "remote-model" }],
          }
        }
        if (command === "update_model_provider") {
          return { provider, affectedRunningSessions: 0 }
        }
        throw new Error(`Unexpected command: ${command}`)
      }
    )
    const client = createBackendClient({
      key: "remote:1",
      name: "Remote",
      transport: {
        call: call as Transport["call"],
        subscribe: async () => () => {},
        isDesktop: () => false,
      },
      remoteConnectionId: 1,
      desktop: false,
    })
    const user = userEvent.setup()
    const { onSaved } = renderDialog(provider, client)

    const models = enMessages.ProviderModels
    await user.click(screen.getByRole("button", { name: models.pick }))
    expect(await screen.findByText("remote-model")).toBeVisible()
    expect(call).toHaveBeenCalledWith("list_provider_models", {
      params: {
        protocol: "gemini",
        baseUrl: "https://gateway.test",
        keySource: { kind: "provider", providerId: 3, apiKey: "test-key" },
        keyHeader: null,
      },
    })

    await user.keyboard("{Escape}")
    await user.click(screen.getByRole("button", { name: "Save" }))
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
    expect(call).toHaveBeenCalledWith("update_model_provider", {
      input: expect.objectContaining({ id: 3, endpoints: provider.endpoints }),
    })
    expect(listProviderModels).not.toHaveBeenCalled()
    expect(updateModelProvider).not.toHaveBeenCalled()
  })
})
