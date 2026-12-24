import type { ComponentType, JSX } from "react";
import { ApiProvider } from "@/route/business/ApiProvider";
import { createReadmePlaygroundClient } from "./readme-playground-fixture";

const client = createReadmePlaygroundClient();

export function ComicListStoryProvider(Story: ComponentType): JSX.Element {
  return (
    <ApiProvider client={client}>
      <Story />
    </ApiProvider>
  );
}
