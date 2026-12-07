import pc from "picocolors";

export const messages = {
  wrongLanguage: () => pc.red("Wrong answer, using TypeScript instead"),
  comingSoon: (label: string) => pc.red(`${label} is coming soon.`),
  pickSomething: () => pc.red("Pick at least one client or a server."),
  cancelled: () => pc.red("Cancelled."),
};
