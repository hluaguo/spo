# US and China (Anihc) World Presets — Design Spec

## Overview

Add two new world presets to the SPO simulation: **US (2026)** and **Anihc (China, 2026)**. These are large-scale nation-themed worlds with 5 districts and 5 groups each, modeling real-world domestic and international dynamics.

## US World — "The United States"

### Districts

| ID | Name | Description |
|---|---|---|
| d-us-1 | Northeast Corridor | DC/NYC/Boston — political, financial & media hub |
| d-us-2 | Sun Belt | TX/FL/AZ — rapid growth, conservative-leaning |
| d-us-3 | Rust Belt | OH/MI/PA — manufacturing & labor heartland |
| d-us-4 | West Coast | CA/WA/OR — tech, entertainment, progressive |
| d-us-5 | Mountain West | CO/MT/NV — energy, resources, military bases |

### Groups

| ID | Name | Description |
|---|---|---|
| g-us-1 | Federal Administration | Government bureaucracy & policy makers |
| g-us-2 | Corporate & Finance | Wall Street, big business, chambers of commerce |
| g-us-3 | Labor & Working Class | Unions, manufacturing, service workers |
| g-us-4 | Media & Academia | Universities, journalism, think tanks |
| g-us-5 | Defense & Foreign Policy | Pentagon, State Dept, defense contractors |

### District-Group Mapping

- Northeast Corridor → Federal Administration, Media & Academia
- Sun Belt → Corporate & Finance, Defense & Foreign Policy
- Rust Belt → Labor & Working Class
- West Coast → Corporate & Finance, Media & Academia
- Mountain West → Defense & Foreign Policy, Labor & Working Class

## China World — "Anihc"

### Districts

| ID | Name | Description |
|---|---|---|
| d-cn-1 | Beijing | Political capital — party leadership & central government |
| d-cn-2 | Shanghai | Financial center — global trade & commercial hub |
| d-cn-3 | Pearl River Delta | Guangzhou/Shenzhen — manufacturing & tech innovation |
| d-cn-4 | Inland Provinces | Agriculture, resources, rural population |
| d-cn-5 | Hong Kong SAR | Special administrative region, financial gateway |

### Groups

| ID | Name | Description |
|---|---|---|
| g-cn-1 | Chinese Communist Party | Party leadership, governance, propaganda |
| g-cn-2 | State-Owned Enterprises | National oil, banking, telecom, infrastructure |
| g-cn-3 | Tech & Private Sector | Alibaba, Tencent, Huawei, innovation economy |
| g-cn-4 | Rural & Migrant Workers | Agriculture, factory labor, internal migrants |
| g-cn-5 | People's Liberation Army | Military, security, foreign influence |

### District-Group Mapping

- Beijing → CCP, SOEs, PLA
- Shanghai → SOEs, Tech & Private, Rural & Migrant
- Pearl River Delta → Tech & Private, Rural & Migrant
- Inland Provinces → Rural & Migrant, PLA
- Hong Kong SAR → CCP, Tech & Private

## Implementation

- Both presets added to `src/world/presets.ts` as entries in the `presets` array
- Each uses the existing `createPs` helper with `presetIdPrefix: "us"` and `"cn"` prefixes
- Roles: reuse existing role strings ("reactor", "debater", "politician", "analyst", "mediator", "agitator", "contrarian", "follower", "expert", "influencer")
- Each district-group pair generates `psPerGroup` Ps (controlled by the ScaleLevel)
- Names are drawn from a country-appropriate pool
- Roles and personality/perspective/behavior strings tailored per group for authenticity
