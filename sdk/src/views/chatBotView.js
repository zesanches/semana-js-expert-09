import { marked } from "https://cdn.jsdelivr.net/npm/marked/lib/marked.esm.js";

export class ChatbotView {
  #config;
  #container = document.querySelector("#ewcb-widget");
  #header = document.querySelector(".ewcb-chat-header");
  #messages = document.querySelector("#ewcb-messages");
  #input = document.querySelector("#ewcb-input");
  #form = document.querySelector("#ewcb-form");
  #openBtn = document.querySelector("#ewcb-open-btn");
  #stopBtn = document.querySelector("#ewcb-stop");
  #closeBtn = document.querySelector("#ewcb-close-btn");
  #chatWin = document.querySelector("#ewcb-chat-window");
  #floatingIcon = document.querySelector("#ewcb-icon");
  #floatingIconBadge = document.querySelector(".ewcb-btn-badge");
  #welcomeBubble = null;

  constructor(config) {
    this.#config = config;
    this.#applyTheme();
    this.#setHeader();
    this.#setFloatingIcon();
    this.setTypingDotDuration();
  }

  setupEventHandlers({ onOpen, onSend, onStop }) {
    this.#openBtn.onclick = () => {
      this.openChat();
      onOpen();
    };
    this.#stopBtn.onclick = () => {
      onStop();
    };
    this.#closeBtn.onclick = () => {
      this.closeChat();
    };
    this.#form.onsubmit = (e) => {
      e.preventDefault();
      const val = this.#input.value.trim();
      if (!val) return;
      this.appendUserMessage(val);
      this.clearInput();
      onSend(val);
    };
  }

  setInputEnabled(enabled) {
    this.#input.disabled = !enabled;
    this.#form.querySelector("button[type=submit]").disabled = !enabled;
    this.#stopBtn.disabled = enabled;
  }

  openChat() {
    this.#chatWin.style.display = "flex";
    this.#floatingIconBadge.style.display = "none";
    setTimeout(() => this.focusInput(), 180);
    this.hideWelcomeBubble();
  }
  closeChat() {
    this.#chatWin.style.display = "none";
  }

  renderWelcomeBubble() {
    this.#removeElement(this.#welcomeBubble);
    const bubble = document.createElement("div");
    bubble.className = "ewcb-welcome-bubble";
    bubble.textContent = this.#config.welcomeBubble;
    bubble.onclick = () => {
      this.openChat();
    };
    document.body.appendChild(bubble);
    this.#welcomeBubble = bubble;
  }

  hideWelcomeBubble() {
    if (this.#welcomeBubble) this.#welcomeBubble.style.display = "none";
  }

  /** CORE: Render bot message HTML, always via this helper */
  #renderBotMessageHTML(text, renderMarkdown = true) {
    return `
            <img src="${
              this.#config.botAvatar
            }" class="ewcb-avatar" alt="Bot Avatar" />
            <div class="ewcb-message-content">${
              renderMarkdown ? marked.parse(text) : text
            }</div>
        `;
  }

  appendBotMessage(text, element = null, renderMarkdown = true) {
    const el = element || this.#createBotMessage();
    el.innerHTML = this.#renderBotMessageHTML(text, renderMarkdown);
    this.#append(el);
  }

  createStreamingBotMessage() {
    const element = this.#createBotMessage();
    this.#append(element);
    return element;
  }

  updateStreamingBotMessage(element, text, renderMarkdown = true) {
    element.innerHTML = this.#renderBotMessageHTML(text, renderMarkdown);
    this.#scrollToBottom();
  }

  #scrollToBottom() {
    this.#messages.scrollTop = this.#messages.scrollHeight;
  }

  appendUserMessage(text) {
    const msg = this.#createUserMessage(text);
    this.#append(msg);
  }

  #createBotMessage() {
    const msg = document.createElement("div");
    msg.className = "ewcb-message ewcb-message-bot";
    return msg;
  }

  #createUserMessage(text) {
    const msg = document.createElement("div");
    msg.className = "ewcb-message ewcb-message-user";
    msg.innerHTML = `<div class="ewcb-message-content">${text}</div>`;
    return msg;
  }

  showTypingIndicator() {
    this.hideTypingIndicator();

    const indicator = document.createElement("div");
    indicator.className = "ewcb-typing-indicator";
    indicator.innerHTML = `
            <span class="ewcb-typing-dot"></span>
            <span class="ewcb-typing-dot"></span>
            <span class="ewcb-typing-dot"></span>
        `;
    this.#append(indicator);
  }

  hideTypingIndicator() {
    this.#removeElement(this.#messages.querySelector(".ewcb-typing-indicator"));
  }

  clearInput() {
    this.#input.value = "";
  }
  focusInput() {
    this.#input.focus();
  }

  setTypingDotDuration() {
    const delayMs = Number(this.#config.typingDelay) || 1200;
    const durationSec = Math.max(0.6, (delayMs / 1000) * 0.66);
    this.#container.style.setProperty("--typingDotDuration", `${durationSec}s`);
  }

  #append(msgNode) {
    this.#messages.appendChild(msgNode);
    this.#scrollToBottom();
  }

  #removeElement(el) {
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  #applyTheme() {
    Object.entries(this.#config).forEach(([k, v]) => {
      if (
        typeof v === "string" &&
        (k.endsWith("Color") ||
          k.endsWith("Bubble") ||
          k.endsWith("Text") ||
          k === "buttonColor")
      ) {
        this.#container.style.setProperty(`--${k}`, v);
      }
    });
  }
  #setHeader() {
    this.#header.querySelector("#ewcb-header-icon").src = this.#config.iconUrl;
    this.#header.querySelector("#ewcb-chatbot-name").textContent =
      this.#config.chatbotName;
  }
  #setFloatingIcon() {
    this.#floatingIcon.src = this.#config.iconUrl;
  }

  /**
   * Pergunta ao usuário se quer usar fallback (ex: Hugging Face)
   * @param {Array<{id: string, label: string, description?: string}>} options
   * @param {(choice: string) => void} onChoice
   */
  askUserForFallback(options, onChoice) {
    const wrapper = document.createElement("div");
    wrapper.className = "ewcb-fallback-selector";
    wrapper.style.margin = "12px 0";
    wrapper.style.padding = "12px";
    wrapper.style.border = "1px solid #ddd";
    wrapper.style.borderRadius = "8px";
    wrapper.style.background = "#f9f9f9";

    const title = document.createElement("div");
    title.innerHTML = marked.parse(
      "⚠️ Seu navegador não suporta IA local.\n\nEscolha uma opção:"
    );
    wrapper.appendChild(title);

    options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.textContent = opt.label;
      btn.style.display = "block";
      btn.style.margin = "6px 0";
      btn.style.padding = "8px 14px";
      btn.style.border = "none";
      btn.style.borderRadius = "6px";
      btn.style.cursor = "pointer";
      btn.style.background = "#4285f4";
      btn.style.color = "#fff";
      btn.style.fontSize = "14px";

      btn.addEventListener("click", () => {
        wrapper.remove();
        onChoice(opt.id);
      });

      wrapper.appendChild(btn);

      if (opt.description) {
        const desc = document.createElement("div");
        desc.innerHTML = marked.parse(opt.description);
        desc.style.fontSize = "12px";
        desc.style.color = "#555";
        desc.style.marginBottom = "8px";
        wrapper.appendChild(desc);
      }
    });

    this.#messages.appendChild(wrapper);
  }
}
