export class ChromeNativeProvider {
  #messages = [];
  #session = null;

  async init(initialPrompts) {
    if (!("LanguageModel" in window)) {
      throw new Error("Modelo de IA nativo não disponível neste navegador.");
    }

    this.#messages.push({
      role: "system",
      content: initialPrompts,
    });

    return this.#createSession();
  }

  async #createSession() {
    this.#session = await LanguageModel.create({
      initialPrompts: this.#messages,
      expectedInputLanguages: ["pt"],
    });

    return this.#session;
  }

  prompt(text, signal) {
    this.#messages.push({
      role: "user",
      content: text,
    });

    return this.#session.promptStreaming(this.#messages, {
      signal,
    });
  }
}
