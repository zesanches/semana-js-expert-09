// @ts-check

import { PromptService } from "../services/promptService.js";
import { HuggingFaceProvider } from "../providers/huggingFaceProvider.js";

/**
 * @typedef {import("../views/chatBotView.js").ChatbotView} ChatBotView
 * @typedef {import("../services/promptService.js").PromptService} PromptService
 */

export class ChatbotController {
  #abortController;
  #chatbotView;
  #promptService;

  /**
   * @param {Object} deps - Dependencies for the class.
   * @param {ChatBotView} deps.chatbotView - The chatbot view instance.
   * @param {PromptService} deps.promptService - The prompt service instance.
   */
  constructor({ chatbotView, promptService }) {
    this.#chatbotView = chatbotView;
    this.#promptService = promptService;
  }

  async init({ firstBotMessage, text }) {
    this.#setupEvents();
    this.#chatbotView.renderWelcomeBubble();
    this.#chatbotView.setInputEnabled(true);
    this.#chatbotView.appendBotMessage(firstBotMessage, null, false);

    try {
      return await this.#promptService.init(text);
    } catch (err) {
      // Se não suportar nativo → perguntar fallback
      this.#chatbotView.askUserForFallback(
        [
          {
            id: "huggingface",
            label: "🌐 Usar Hugging Face",
            description:
              "Conecta-se à API Hugging Face para usar modelos online.",
          },
          {
            id: "chrome",
            label: "⬇️ Baixar Chrome Canary",
            description: "Melhor suporte nativo com IA local.",
          },
        ],
        async (choice) => {
          if (choice === "huggingface") {
            this.#promptService = new PromptService(new HuggingFaceProvider());

            await this.#promptService.init(text);
            this.#chatbotView.appendBotMessage("✅ Conectado ao Hugging Face!");
          } else if (choice === "chrome") {
            window.open("https://www.google.com/chrome/canary/", "_blank");
          }
        }
      );

      this.#chatbotView.setInputEnabled(false);
    }
  }

  #setupEvents() {
    this.#chatbotView.setupEventHandlers({
      onOpen: this.#onOpen.bind(this),
      onSend: this.#chatBotReply.bind(this),
      onStop: this.#handleStop.bind(this),
    });
  }

  #handleStop() {
    this.#abortController.abort();
  }

  async #chatBotReply(userMsg) {
    this.#chatbotView.showTypingIndicator();
    this.#chatbotView.setInputEnabled(false);

    try {
      this.#abortController = new AbortController();

      const contentNode = this.#chatbotView.createStreamingBotMessage();
      const response = await this.#promptService.prompt(
        userMsg,
        this.#abortController.signal
      );
      let fullResponse = "";
      let lastMessage = "noop";
      const updateText = () => {
        if (!fullResponse) return;
        if (fullResponse === lastMessage) return;

        lastMessage = fullResponse;
        this.#chatbotView.hideTypingIndicator();
        this.#chatbotView.updateStreamingBotMessage(contentNode, fullResponse);
      };

      const intervalId = setInterval(updateText, 200);
      const stopGenerating = () => {
        clearInterval(intervalId);
        updateText();
        this.#chatbotView.setInputEnabled(true);
      };

      this.#abortController.signal.addEventListener("abort", stopGenerating);

      for await (const chunk of response) {
        fullResponse += chunk;
      }

      stopGenerating();
    } catch (error) {
      this.#chatbotView.hideTypingIndicator();
      if (error.name === "AbortError")
        return console.log("Request aborted by the user!");

      this.#chatbotView.appendBotMessage("Erro ao obter. resposta da AI");
      console.log("AI prompt error", error);
    }
  }

  async #onOpen() {
    const errors = this.#checkRequirements();

    if (errors.length) {
      // Mostra mensagens
      const messages = errors.join("\n\n");
      this.#chatbotView.appendBotMessage(messages);

      // Botão de download
      this.#chatbotView.appendCustomElement(`
      <div style="margin-top: 12px;">
        <button
          onclick="window.open('https://www.google.com/chrome/canary/', '_blank')"
          style="padding: 8px 16px; background: #4285f4; color: #fff; border: none; border-radius: 6px; cursor: pointer;">
          🔽 Baixar Chrome Canary
        </button>
      </div>
    `);

      this.#chatbotView.setInputEnabled(false);
      return;
    }

    // Se passou nos requisitos, habilita o input
    this.#chatbotView.setInputEnabled(true);
  }

  #checkRequirements() {
    const errors = [];
    // @ts-ignore
    const iChrome = window.chrome;
    if (!iChrome) {
      errors.push(
        "⚠️ Este recurso só funciona no Google Chrome ou Chrome Canary (versão recente)."
      );
    }
    if (!("LanguageModel" in window)) {
      errors.push("⚠️ As APIs nativas de IA não estão ativas.");
      errors.push("Ative a seguinte flag em chrome://flags/:");
      errors.push(
        "- Prompt API for Gemini Nano (chrome://flags/#prompt-api-for-gemini-nano)"
      );
      errors.push("Depois reinicie o Chrome e tente novamente.");
    }

    return [];
  }
}
