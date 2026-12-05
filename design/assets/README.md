# design/assets/

Image files from the prototype canvas. Each file matches the canvas SHA-256 (checked 2026-12-05).
The page files in `design/pages/` point to these images as `/_blob/<id>`. Use this table to swap them.

| File | Canvas id (`/_blob/…`) | Used in |
|---|---|---|
| `an-emblem-white.svg` | `dcf3a0eff3b435e355c82a9a2d268c2a` | Header logo, Footer |
| `an-emblem-blue.svg` | `d06cfaefd6be5fe65615454de8e5bf59` | Resolutions: Assembled Council |
| `sc-emblem-gold.svg` (fill `#C29B2C`) | `99bb3257138370f2b9603976a60fcde6` | Resolutions: Security Council |
| `hero-assembled-nations-hq.jpg` | `8fdcc614394c04b877560373d4c0a523` | Home hero (`background-position: 53% 62%`) |
| `treaty-of-deva-cover.jpg` | `ed06b6cf974a837af485f5d86adc0cd2` | Charter |
| `card-organs.jpg` | `543c85cec77f8ccde6fd460c60138b06` | NavCard `organs` |
| `card-members.jpg` | `72b316bd891120b22c2d075ff38ee964` | NavCard `members` |
| `card-agencies.jpg` | `6e1d76cbe09c19ec5dfe45281f0f3fb1` | NavCard `agencies` |
| `card-missions.jpg` | `df25ba9313de886d8f3ee730db904674` | NavCard `missions` |
| `card-resolutions.jpg` | `8c37b588d68376f2f5a759e970935de4` | NavCard `resolutions` |
| `card-stats.jpg` | `9bf74c050cb1ea50bf47c06dbf0f7a15` | NavCard `stats` |
| `card-charter.jpg` | `fe4d6e8e93737562570b71798281fe2c` | NavCard `charter` |
| `card-news.jpg` | `fc88797e8cc82a01ba1fd98d27e2dcaf` | NavCard `news` |
| `organ-assembled-council.jpg` | `0331820205ac936e984b240124ee8fe5` | Organs |
| `organ-security-council.jpg` | `5131b15d59e9f61714ec67f7e1f85011` | Organs |
| `organ-tribunal-court.jpg` | `b090a846dcbe680b60b9e26499fb157d` | Organs |
| `organ-secretariat.jpg` | `3927f78661ba53d6c208167a08dadea8` | Organs |

The emblems are final (laurel wreath with a plain white dove, confirmed 2026-12-05). The photos are placeholder stock photos. `ROADMAP.md` lists their replacement with AN-made images.
In the site, put the files in `public/images/` (or use Astro's image pipeline) and keep these names.
