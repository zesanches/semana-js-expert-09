export class HuggingFaceProvider {
  #apiUrl;
  #token;
  #messages = [];
  #model;

  /**
   * @param {string} model - Nome do modelo no Hugging Face Hub (ex: 'meta-llama/Meta-Llama-3-8B-Instruct')
   * @param {string} token - Token de autenticação HF
   */
  constructor(model, token) {
    this.#model = "meta-llama/Llama-3.1-8B-Instruct";
    this.#apiUrl = `https://api-inference.huggingface.co/models/${this.#model}`;
    this.#token = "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";
  }

  async init(initialPrompt) {
    this.#messages = []; // Limpa o histórico ao iniciar
    if (initialPrompt) {
      this.#messages.push({
        role: "system",
        content: initialPrompt,
      });
    }
    return true;
  }

  /**
   * Constrói o prompt formatado de acordo com o Chat Template do Llama 3.
   * Isso é crucial para o modelo entender a conversa.
   */
  #buildLlama3Prompt() {
    let prompt = "<|begin_of_text|>";
    for (const message of this.#messages) {
      prompt += `<|start_header_id|>${message.role}<|end_header_id|>\n\n${message.content}<|eot_id|>`;
    }
    // Adiciona o início da resposta do assistente para ele continuar
    prompt += `<|start_header_id|>assistant<|end_header_id|>\n\n`;
    return prompt;
  }

  async *prompt(userMsg, signal) {
    this.#messages.push({
      role: "user",
      content: userMsg,
    });

    const formattedPrompt = this.#buildLlama3Prompt();

    const response = await fetch(this.#apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.#token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: formattedPrompt,
        parameters: {
          max_new_tokens: 512, // Um pouco mais de espaço para respostas completas
          return_full_text: false, // 🔹 IMPORTANTE: Retorna apenas a resposta do modelo!
          stop: ["<|eot_id|>", "<|end_header_id|>"], // Tokens para parar a geração
        },
      }),
      signal,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Erro da API HF:", errorText);
      throw new Error(`Erro na API do Hugging Face: ${response.status}`);
    }

    const result = await response.json();
    const generatedText =
      result[0]?.generated_text || "[HF] Nenhuma resposta gerada.";

    // Adiciona a resposta do assistente ao histórico
    this.#messages.push({
      role: "assistant",
      content: generatedText,
    });

    // O streaming simulado continua funcionando perfeitamente
    const chunkSize = 50;
    for (let i = 0; i < generatedText.length; i += chunkSize) {
      yield generatedText.slice(i, i + chunkSize);
    }
  }
}
