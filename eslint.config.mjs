import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// The four layers as import rules. A file's layer comes from its name or folder,
// never from a list of pages, so a new page is covered the day it is created.
// Several blocks can match one file and the last one wins, whole: the order below
// goes from the default (Presentation, the strictest) to the named layers.

const EXT = "{ts,tsx,js,jsx,mts,mjs}";
const TREES = "{app,components,hooks,shared}";

// What an import points at. "@/x", "../x" and "../../shared/x" are the same file,
// and a page may be called "models" or "integrations" without being one.
const layerFolder = (name) =>
  `(^|/)shared/${name}(/|$)|^(\\./)?(\\.\\./)+${name}(/|$)`;
const fileKind = (kind) => `\\.${kind}(\\.[cm]?[jt]sx?)?$`;

const imports = {
  database: "^(@/|(\\.{1,2}/)+)db(/|$)|^drizzle-(orm|kit)(/|$)|^@libsql/",
  databaseModules: "^(@/|(\\.{1,2}/)+)db/|^(\\.{1,2}/)+db$|^drizzle-(orm|kit)(/|$)|^@libsql/",
  models: layerFolder("models"),
  integrations: layerFolder("integrations"),
  policies: `${layerFolder("policies")}|${fileKind("policy")}`,
  services: `${layerFolder("services")}|${fileKind("service")}`,
  actions: `${layerFolder("actions")}|${fileKind("action")}|(^|/)action-[^/]+$`,
  routes: "(^|/)route(\\.[jt]sx?)?$",
  presentation:
    "\\.(hook|query|mutation)(\\.[jt]sx?)?$|(^|/)use-[^/]+$|(^|/)state(\\.[jt]sx?)?$|^@/(components|hooks)/|^(\\.{1,2}/)+components/",
  clientLibraries: "^(react|react-dom|jotai|@tanstack/[^/]+)(/|$)",
  next: "^next(/|$)",
  app: "^(@/|(\\.\\./)+)app/",
  auth: "^(@/|(\\.{1,2}/)+)lib/auth(/index)?$",
  authInternals: "^(@/|(\\.{1,2}/)+)lib/auth/(client|credentials)$",
  anyAuth: "^(@/|(\\.{1,2}/)+)lib/auth(/|$)",
};

const deny = (regex, message, options) => ({ regex, message, ...options });

const restrictImports = (...patterns) => ({
  "no-restricted-imports": ["error", { patterns }],
});

// A Server Action declared under another name would be a Controller no rule sees.
const onlyActionsUseServer = {
  "no-restricted-syntax": [
    "error",
    {
      selector: "ExpressionStatement[directive='use server']",
      message:
        "Only a *.action.ts file declares a Server Action. Move it to behaviors/[name]/[name].action.ts and call it from the behavior's hook.",
    },
  ],
};
const allowUseServer = { "no-restricted-syntax": "off" };

const presentation = [
  deny(
    imports.services,
    "Presentation cannot import a Service. Call the behavior's Action or Route from its hook, query or mutation, and import the types the Action re-exports.",
  ),
  deny(
    imports.models,
    "Presentation cannot import a Model, not even its types. Read through the behavior's Action and use the result type it re-exports.",
  ),
  deny(
    imports.database,
    "Presentation cannot reach the database. Put the query in a Model, call it from a Service, and read it through an Action.",
  ),
  deny(
    imports.policies,
    "Presentation cannot decide permission. Let the Service ask the Policy and return what the screen needs to know.",
  ),
  deny(
    imports.integrations,
    "Presentation cannot call an Integration. Call it from a Service and reach that Service through an Action or Route.",
  ),
  deny(
    imports.auth,
    "Pages read the session with getUser(). Signing in, up or out belongs in an authentication Action under app/auth.",
    { importNames: ["auth"] },
  ),
];

const components = [
  ...presentation,
  deny(
    "^jotai(/|$)",
    "Components do not touch atoms. Read and set the state through a hook, and import the hook.",
    // The root provider holds no state of its own.
    { allowImportNames: ["Provider"] },
  ),
  deny(
    imports.actions,
    "Components do not call Actions. Call it in the behavior's hook (use-[name].hook.ts) and import the hook.",
  ),
];

const controllers = [
  deny(
    imports.database,
    "Controllers cannot reach the database, not even for its types. Call the behavior's Service; its Model owns the query, and the Service exports the result type.",
  ),
  deny(
    imports.models,
    "Controllers cannot import a Model, not even its types. Call the behavior's Service and import the result type from it.",
  ),
  deny(
    imports.policies,
    "Controllers do not decide permission. Pass the actor to the Service, which asks the Policy.",
  ),
  deny(
    imports.integrations,
    "Controllers cannot call an Integration. Call the behavior's Service, which owns the external effect.",
  ),
  deny(
    `${imports.clientLibraries}|${imports.presentation}`,
    "Controllers run on the server and know nothing of the screen. Move this code to a hook, query or component.",
  ),
  deny(
    imports.authInternals,
    "Controllers use getUser() from @/lib/auth. The browser client and the credential helpers are not for them.",
  ),
];

const services = [
  deny(
    "^@/db$",
    "Services cannot query. Move the query to a Model in shared/models; from @/db a Service may import only withTransaction.",
    { allowImportNames: ["withTransaction"] },
  ),
  deny(
    imports.databaseModules,
    "Services cannot query. Move the query to a Model in shared/models and call the Model.",
  ),
  deny(
    `${imports.actions}|${imports.routes}`,
    "Services cannot import a Controller. Move the shared rule into a Service, and declare the types here: the Action re-exports them.",
  ),
  deny(
    imports.next,
    "Services know nothing of the transport. Read the request in the Action or Route and pass plain values to execute().",
  ),
  deny(
    `${imports.clientLibraries}|${imports.presentation}`,
    "Services cannot import Presentation. Keep the rule here and let the hook read it through the Action.",
  ),
];

const policies = [
  deny(
    imports.database,
    "Policies never query. Load the records in the Service's execute() and pass them to the Policy.",
  ),
  deny(
    imports.models,
    "Policies never load data. Load the records in the Service and pass them in; only a record type may come from a Model (import type).",
    { allowTypeImports: true },
  ),
  deny(
    imports.integrations,
    "Policies never call out. Call the Integration in the Service and pass its answer to the Policy.",
  ),
  deny(
    `${imports.services}|${imports.actions}|${imports.routes}|${imports.next}|${imports.anyAuth}|${imports.clientLibraries}|${imports.presentation}`,
    "Policies are pure decisions over an actor and loaded records. Take what this import gives as an argument.",
  ),
];

const aboveInfrastructure = `${imports.app}|${imports.services}|${imports.actions}|${imports.routes}|${imports.next}|${imports.clientLibraries}|${imports.presentation}`;

const models = [
  deny(
    imports.policies,
    "Models never authorize. Ask the Policy in the Service, before or after calling the Model.",
  ),
  deny(
    imports.integrations,
    "Models only query the database. Call the Integration from the Service.",
  ),
  deny(
    aboveInfrastructure,
    "Models cannot import a layer above them. Pass the values in as arguments, and declare the types here.",
  ),
  deny(
    imports.anyAuth,
    "Models never know who is calling. Take the id to filter by as an argument.",
  ),
];

const integrations = [
  deny(
    imports.database,
    "Integrations only talk to the external system. Query through a Model from the Service.",
  ),
  deny(
    imports.models,
    "Integrations only talk to the external system. Load the record in the Service and pass its values in.",
  ),
  deny(
    imports.policies,
    "Integrations never authorize. Ask the Policy in the Service before calling the Integration.",
  ),
  deny(
    aboveInfrastructure,
    "Integrations cannot import a layer above them. Pass the values in as arguments, and declare the types here.",
  ),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    name: "layers/presentation-by-default",
    files: [`${TREES}/**/*.${EXT}`],
    rules: { ...restrictImports(...presentation), ...onlyActionsUseServer },
  },
  {
    name: "layers/components",
    files: [
      `${TREES}/**/*.{tsx,jsx}`,
      `app/**/components/**/*.${EXT}`,
      `{components,shared/components}/**/*.${EXT}`,
    ],
    rules: restrictImports(...components),
  },
  {
    // Fixtures seed the database. Only plain .ts: a page may be called "tests".
    name: "layers/test-support",
    files: [`${TREES}/**/tests/**/*.ts`],
    rules: { "no-restricted-imports": "off" },
  },
  {
    name: "layers/hooks-and-queries",
    files: [
      `${TREES}/**/*.{hook,query,mutation}.${EXT}`,
      `${TREES}/**/use-*.${EXT}`,
      `${TREES}/**/state.${EXT}`,
    ],
    rules: restrictImports(...presentation),
  },
  {
    name: "layers/controllers",
    files: [
      `{app,shared}/**/*.action.${EXT}`,
      `{app,shared}/**/action-*.${EXT}`,
      `{app/**/shared,shared}/actions/**/*.${EXT}`,
      `app/**/route.${EXT}`,
      `{app,shared}/**/workflows/**/*.${EXT}`,
    ],
    rules: {
      ...restrictImports(
        ...controllers,
        deny(
          imports.auth,
          "Controllers read the session with getUser(). Call the authentication provider from a Service through an Integration.",
          { importNames: ["auth"] },
        ),
      ),
      ...allowUseServer,
    },
  },
  {
    // Nothing but the session is at stake here, so no Service stands between
    // these and the provider. Every other Controller rule still holds.
    name: "layers/authentication-controllers",
    files: [
      "app/auth/**/*.action.ts",
      "app/auth/**/route.ts",
      "app/api/auth/**/route.ts",
      "shared/actions/sign-out.action.ts",
    ],
    rules: restrictImports(...controllers),
  },
  {
    name: "layers/services",
    files: [
      `{app,shared}/**/*.service.${EXT}`,
      `{app/**/shared,shared}/services/**/*.${EXT}`,
    ],
    rules: {
      ...restrictImports(...services),
      ...onlyActionsUseServer,
      "no-restricted-globals": [
        "error",
        {
          name: "Headers",
          message:
            "Services receive plain application values; HTTP headers belong in Controllers or Integrations.",
        },
        {
          name: "Request",
          message:
            "Services receive plain application values; HTTP requests belong in Controllers.",
        },
        {
          name: "Response",
          message:
            "Services return application results; HTTP responses belong in Controllers.",
        },
      ],
    },
  },
  {
    name: "layers/policies",
    files: [
      `{app,shared}/**/*.policy.${EXT}`,
      `{app/**/shared,shared}/policies/**/*.${EXT}`,
    ],
    rules: { ...restrictImports(...policies), ...onlyActionsUseServer },
  },
  {
    name: "layers/models",
    files: [`shared/models/**/*.${EXT}`],
    rules: { ...restrictImports(...models), ...onlyActionsUseServer },
  },
  {
    name: "layers/integrations",
    files: [`shared/integrations/**/*.${EXT}`],
    rules: { ...restrictImports(...integrations), ...onlyActionsUseServer },
  },
  {
    name: "layers/tests",
    files: [`**/*.{test,spec,unit,integration}.${EXT}`],
    rules: { "no-restricted-imports": "off", "no-restricted-globals": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    // The verify server's own build directory (NEXT_DIST_DIR).
    ".next-verify/**",
    ".worktrees/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Overlays: linted once copied over the root, where their imports resolve.
    "examples/**",
  ]),
]);

export default eslintConfig;
