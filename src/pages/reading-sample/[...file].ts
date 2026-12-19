import type { APIRoute, GetStaticPaths } from "astro";

// Local fixtures are never emitted by a production build.
export const getStaticPaths: GetStaticPaths = () => {
  if (!import.meta.env.DEV) return [];
  const data = import.meta.glob<string>("../../fixtures/reading/**/*.json", {
    eager: true, query: "?raw", import: "default",
  });
  return Object.entries(data).map(([path, json]) => ({
    params: { file: path.split("/fixtures/reading/")[1] },
    props: { json },
  }));
};

export const GET: APIRoute = ({ props }) =>
  new Response(props.json, { headers: { "Content-Type": "application/json" } });
