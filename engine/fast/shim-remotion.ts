// Stand-in for the few Remotion calls the kit makes, so the same world code runs in the fast (plain-page) renderer.
export const staticFile = (p: string) => "/public/" + p.replace(/^\/+/, "");
export const getInputProps = () => ((globalThis as unknown as { __props?: Record<string, unknown> }).__props ?? {});
