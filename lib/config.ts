export const SITE_CONFIG = {
  name: "Algo",
  title: "Algo — Algorithm & Flowchart Builder",
  description:
    "A minimal algorithm and flowchart builder for writing pseudocode and visualizing standard flowcharts.",
  githubUrl:
    process.env.NEXT_PUBLIC_GITHUB_URL ?? "https://github.com/parsanaderidev/algo",
  author: {
    name: "Parsa Naderi",
    url: "https://parsanaderi-dev.vercel.app",
    avatar: "/images/parsa-naderi.jpg",
  },
} as const;
