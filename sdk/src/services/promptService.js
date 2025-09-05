import { ChromeNativeProvider } from "../providers/chromeNativeProvider.js";
import { HuggingFaceProvider } from "../providers/huggingFaceProvider.js";

export class PromptService {
  #provider;

  constructor(provider) {
    this.#provider = provider;
  }

  async init(initialPrompts) {
    if ("LanguageModel" in window) {
      this.#provider = new ChromeNativeProvider();

      return await this.#provider.init(initialPrompts);
    }

    return await this.#provider.init(initialPrompts);
  }

  async prompt(text, signal) {
    if (!this.#provider) {
      throw new Error("Provider não inicializado. Chame init() primeiro.");
    }
    return await this.#provider.prompt(text, signal);
  }
}
