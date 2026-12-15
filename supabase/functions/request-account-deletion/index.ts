import { deletionHandler } from './handler.ts';
Deno.serve(deletionHandler(Deno.env));
