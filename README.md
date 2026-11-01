# Hero Appearance mod for Fallout 2

[![Build status](https://github.com/BGforgeNet/Fallout2_Hero_Appearance/actions/workflows/package.yml/badge.svg)](https://github.com/BGforgeNet/Fallout2_Hero_Appearance/actions/workflows/package.yml)
[![Translation status](https://hive.bgforge.net/widgets/fallout/-/hero-appearance/svg-badge.svg)](https://hive.bgforge.net/projects/fallout/hero-appearance/)
[![Telegram](https://img.shields.io/badge/telegram-join%20%20%20%20%E2%9D%B1%E2%9D%B1%E2%9D%B1-darkorange?logo=telegram)](https://t.me/bgforge)
[![Discord](https://img.shields.io/discord/420268540700917760?logo=discord&label=discord&color=blue&logoColor=FEE75C)](https://discord.gg/4Yqfggm)
[![IRC](https://img.shields.io/badge/%23IRC-join%20%20%20%20%E2%9D%B1%E2%9D%B1%E2%9D%B1-darkorange)](https://bgforge.net/irc)

[**Download**](https://github.com/BGforgeNet/Fallout2_Hero_Appearance/releases/latest)
| [**Installation**](#installation)
| [**Report issues**](#bug-reports-feature-requests)

This is a collection of additional **player** character models for Fallout 2 and games based on its engine.

**Notes:**

- This is an art pack for the appearance mod's script, which picks the art by the armor worn. A distribution such as
  RPU ships the script and builds the pack in.
- [Canon](#canon) sets are **already included** into [Restoration Project, updated](https://github.com/BGforgeNet/Fallout2_Restoration_Project). If you use RPU, you **do not need** to download them separately.
- The sets are not guaranteed to be complete.

## Installation

For distributions. To include the pack:

- Append `table/critters.lst` to the distribution's `art/critters/critters.lst`. The set art uses those names.
- Add the sections of `table/appearance.ini` to the distribution's appearance table.
- Ship `mods/hero_appearance.dat` (the set art) and `appearance/<set>.dat` (the sets of the new game selection
  screen) from the [latest release](https://github.com/BGforgeNet/Fallout2_Hero_Appearance/releases/latest).
- The selection screen is sfall's: it needs `EnableHeroAppearanceMod=1` in `ddraw.ini`.

## Contents

### Canon

Main package. Bundled with [RPU](https://github.com/BGforgeNet/Fallout2_Restoration_Project).

- Female: Blonde, Red Haired, Punk Girl.
- Male: Bald, Long Haired, Black dude, Indian (long haired).

### Non-canon

Humorous value, packaged separately. Requires main package to work.

- Vault Boy
- Unicorn

## Bug reports, feature requests

Go to [github issues](https://github.com/BGforgeNet/Fallout2_Hero_Appearance/issues) or [forums](https://forums.bgforge.net/viewforum.php?f=34).

## Additional info

[**Changelog**](docs/changelog.md)
