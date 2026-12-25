# Privacy and Local Storage

## Operating principles

EasyPIVA is designed with a local-first approach.

- Tax calculations run in the browser.
- Quote generation and PDF export happen locally.
- The project requires no user account.
- The repository code does not automatically send calculator or quote data to application backends.
- The Geist and Newsreader fonts are included in the build and served from the same origin, with no requests to external font providers.

## Data processed locally

The app may process the following in the browser:

- financial data entered in the calculators;
- assumptions about tax regime, contributions, and net-income targets;
- quote contents, including supplier data, customer data, line items, notes, and payment details;
- an optional logo uploaded to the quote for preview and export rendering.

## Data stored in the browser

EasyPIVA uses `localStorage` for a limited set of information.

| Key                           | Purpose                                       | Stored data                                                                 |
| ----------------------------- | --------------------------------------------- | --------------------------------------------------------------------------- |
| `easypiva-disclaimer-storage` | Remember acceptance of the initial disclaimer | Boolean acceptance state                                                    |
| `easypiva-theme-mode`         | Remember the selected theme                   | `light` or `dark` value                                                     |
| `easypiva.quote-draft`        | Autosave the quote draft                      | Supplier, customer, line items, amounts, payments, notes, and optional logo |
| `easypiva-storage`            | Legacy compatibility                          | Old disclaimer key, read only during migration                              |

The quote draft may contain personal or business data voluntarily entered by the user. This data stays on the device and in the browser profile in use until it is removed.

If `localStorage` is unavailable or has insufficient space, the app keeps working but shows a visible warning that draft autosave failed.

To reduce the risk of persistence errors, an uploaded quote logo is accepted only within a size limit defined in the frontend before conversion to a data URL.

## What the app code does not do

- It does not create user accounts or sessions.
- It does not implement analytics or profiling cookies.
- It does not automatically synchronize data to project APIs or databases.

If the user opens external links to third-party sites, subsequent browsing falls under the destination site's policies.

## How to delete local data

- Remove site data from the browser settings.
- Delete individual keys from `localStorage` through DevTools for a selective reset.
- On shared devices, deleting the quote draft after use is the safest choice.

## Maintenance notes

If persistence behavior or the scope of processed data changes, update the following together:

- `docs/privacy-and-storage.md`
- `docs/architecture.md`
- `src/pages/Sources.tsx`
- any related public copy or legal documentation
