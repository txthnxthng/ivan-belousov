const normalizeCommand = (value) => value.trim().toLocaleLowerCase('ru-RU').replace(/\s+/g, ' ');

export class CommandRegistry {
  #commands = new Map();

  register(name, description, execute) {
    const key = normalizeCommand(name);
    if (this.#commands.has(key)) throw new Error(`Command already exists: ${key}`);
    this.#commands.set(key, { name: key, description, execute });
  }

  entries() { return [...this.#commands.values()]; }

  has(raw) { return this.#commands.has(normalizeCommand(raw)); }

  async execute(raw, context) {
    const normalized = normalizeCommand(raw);
    // Match the longest registered command: supports commands containing spaces.
    const match = [...this.#commands.values()]
      .sort((a, b) => b.name.length - a.name.length)
      .find(({ name }) => normalized === name || normalized.startsWith(`${name} `));
    if (!match) {
      await context.output.text(`Команда не найдена: ${raw.trim()}\nВведите «команды», чтобы посмотреть список команд.`, context.signal);
      return;
    }
    const rest = normalized.slice(match.name.length).trim();
    await match.execute({ args: rest ? rest.split(' ') : [], ...context });
  }
}
