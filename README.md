# lokalizace.net MCP server

Propojí Clauda (Claude Desktop, Claude Code a jiné MCP klienty) s webem
[lokalizace.net](https://lokalizace.net). Claude pak umí za vás hledat lokalizace,
číst diskuze a hlášení chyb, upravovat vaše projekty a nahrávat k nim nové verze souborů.

Claude vidí a smí jen to, co vy na webu – přihlašuje se vaším účtem.

Zdrojový kód: <https://github.com/michalss/lokalizace-mcp> · ZIP ke stažení: <https://lokalizace.net/apps>

## Co je potřeba

- [Node.js](https://nodejs.org) 20 nebo novější
- účet na lokalizace.net s ověřeným e-mailem

## Instalace

1. Rozbalte ZIP do složky, kde zůstane (např. `C:\Nastroje\lokalizace-mcp`).
2. V té složce otevřete terminál a spusťte:

   ```powershell
   npm install
   copy .env.example .env
   npm run login
   ```

   `npm run login` se zeptá na jméno a heslo (heslo se nezobrazuje ani neukládá)
   a do souboru `.env` uloží přihlašovací tokeny. Tokeny se samy obnovují.

### Claude Code

```powershell
claude mcp add lokalizace-net -- node C:\Nastroje\lokalizace-mcp\index.mjs
```

### Claude Desktop

Nastavení → Vývojář → Upravit konfiguraci a do `claude_desktop_config.json` doplňte:

```json
{
  "mcpServers": {
    "lokalizace-net": {
      "command": "node",
      "args": ["C:\\Nastroje\\lokalizace-mcp\\index.mjs"]
    }
  }
}
```

Pak Claude Desktop restartujte.

## Co umí

- **Hledání a čtení:** `get_search`, `get_games`, `get_games_by_id`, týmy, novinky,
  diskuze, hlášení chyb, notifikace, oblíbené.
- **Vaše projekty:** `get_me_games` – projekty týmů, kde jste vlastník nebo člen.
- **Úprava projektu:** `patch_games_by_id` – název, popis, návod, procenta, stav, kategorie.
- **Nová verze souboru:** `upload_game_file` – nahraje ZIP/RAR/7Z z disku a zapíše ho jako
  novou verzi (s poznámkou „co je nového“).
- **Soubory projektu:** `get_games_by_gameId_files`, smazání a nastavení výchozího souboru.
- `auth_status` – ke kterému webu a jako kdo je server přihlášený.

Upravovat projekt a nahrávat soubory smí jen vlastník nebo správce týmu – stejně jako na webu.

Stačí Claudovi napsat třeba: *„Vypiš moje projekty“* nebo
*„Nahraj C:\Preklady\hra-1.2.zip jako verzi 1.2 k projektu Moje Hra“*.

## Bezpečnost

- Soubor `.env` obsahuje vaše tokeny – nikomu ho neposílejte.
- Odhlášení: `npm run logout`. Změnou hesla na webu se zneplatní všechny tokeny.
- Nahrát jde jen archiv (ZIP/RAR/7Z) nebo obrázek, nikdy skrytý soubor (`.env` apod.).
- `LOKALIZACE_READONLY=1` v `.env` povolí jen čtení – Claude pak nic nezmění.
- Přihlašuje se jen příkazem `npm run login`. Nástroj `login` přímo v Claudovi je vypnutý,
  protože heslo by pak zůstalo v konverzaci (zapnout jde řádkem `LOKALIZACE_LOGIN_TOOL=1` v `.env`).
- Web musí být na `https://`; jinou adresu než `https://lokalizace.net` nastavujte jen pro vývoj.

## Řešení potíží

- **„Nepřihlášen“** – spusťte znovu `npm run login` a restartujte MCP klienta.
- **Nástroj vrací 403** – na tuhle akci váš účet nemá oprávnění (např. cizí projekt).
