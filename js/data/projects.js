/* ==========================================================================
   PROJECT DATA  —  this is the only file you edit to change the Work section.
   ==========================================================================

   TO ADD A PROJECT
   ----------------
   Copy any entry below, drop it into the `projects` array, and change the
   fields. Order within the array is the order it appears on the page.

   CATEGORY FIELDS
   ---------------
   id / label / blurb    The three sections, in page order.
   locked      bool      Optional. Renders the section as a sealed placeholder
                         and makes its projects unreachable. See the block
                         comment above `categories` for the full effect and
                         for how to unlock.
   lockedNote  string    Optional. The line shown in a locked section.

   FIELD REFERENCE
   ---------------
   id        string   Unique, url-safe. Used for deep links: /#work/unsent
   category  string   'software' | 'games' | 'graphics'   (see `categories`)
   title     string   Card + detail heading.
   summary   string   One or two sentences. Shown on the card only.
   year      string   Free text: '2024', '2023 — Present', 'Feb 2024'.
   role      string   Optional. Your role. Shown in the detail meta rail.
   org       string   Optional. Studio, client, or event.
   stack     array    Technologies. First 4 show on the card, all in detail.
   featured  bool     Optional. Spans two columns with a wider hero image.
   status    string   Optional. 'wip' renders a quiet placeholder tile that
                      is not clickable. Omit for normal projects.
   hidden    bool     Optional. Removes the project from the page and its
                      deep link. Also works on a category. Delete to restore.
   cover     object   See IMAGES below. Omit for a generated fallback plate.
   links     array    [{ label, href }] — buttons in the detail view.
   body      array    The write-up. See BLOCKS below.

   IMAGES
   ------
   cover: {
     src:    'img/projects/covers/Thing-1200.jpg',   // large / detail hero
     small:  'img/projects/covers/Thing-640.jpg',    // optional, card srcset
     alt:    'Describe what is on screen.',
     fit:    'cover',       // 'cover'   crop to fill — screenshots, renders
                            // 'contain' never crop — UI, diagrams, logos.
                            //           Letterboxing is filled with a blurred
                            //           copy of the image, so no dead bars.
     focal:  '50% 40%',     // with fit:'cover', which part survives the crop.
                            // '50% 50%' centre (default), '50% 0%' top, etc.
     ratio:  '16 / 10'      // optional. Pins the frame's shape, overriding the
                            // default the card or hero would use. Set it to the
                            // image's own ratio ('1600 / 1111') and a 'contain'
                            // image fills the frame exactly — no blurred bars.
   }

   `image` blocks in `body` take the same src/alt/fit/focal/ratio fields.

   Generate sized derivatives with:
     sips -s format jpeg -s formatOptions 78 -Z 1200 in.png --out out-1200.jpg
     sips -s format jpeg -s formatOptions 72 -Z 640  in.png --out out-640.jpg

   BLOCKS  (the `body` array)
   --------------------------
   { type: 'h',       text: 'Section heading' }
   { type: 'p',       text: 'Prose. Supports **bold**, *italic*, `code`,
                             and [links](https://example.com).' }
   { type: 'ul',      items: ['Bullet one', 'Bullet two'] }
   { type: 'quote',   text: 'Pulled quote.', cite: 'Optional attribution' }
   { type: 'code',    lang: 'hlsl', code: '...' }
   { type: 'video',   provider: 'youtube', id: 'VIDEO_ID', caption: '...' }
                      // Renders a click-to-load poster. Nothing is requested
                      // from YouTube until the visitor presses play.
                      // Add ratio: '9 / 16' for a Short — it also switches to
                      // the vertical thumbnail and narrows the frame.
   { type: 'video',   src: 'video/clip.mp4', poster: '...jpg', ratio: '16 / 9',
                      wide: true, loop: true, caption: '...' }
                      // A local file. A silent clip loops muted on its own
                      // (loop: false gives a click-to-play instead, and a
                      // viewer who asked for reduced motion always gets one).
                      // wide: true lets a dense capture spill into the gutter
                      // beside the text column. `image` blocks take it too.
                      // Encode with:
                      //   ffmpeg -i in.mp4 -vf scale=1280:-2 -c:v libx264 \
                      //     -crf 24 -preset slow -pix_fmt yuv420p \
                      //     -movflags +faststart -an out.mp4
   { type: 'image',   src: '...', alt: '...', caption: '...', fit: 'cover' }
   { type: 'steps',   items: [ { title, text, code, lang, after } ] }
                      // A numbered pipeline. `code` and `after` are optional,
                      // for a step that needs a snippet mid-explanation.
   { type: 'entries', items: [ ... ] }
                      // A sub-grid, for collections like game jams. Each item:
                      // { title, event, date, blurb, tags: [], image: {...},
                      //   links: [{ label, href }] }
   ========================================================================== */

window.WORK = {

  /* ======================================================================
     TWO SECTIONS ARE TEMPORARILY LOCKED  (set 2026-08-26)
     ======================================================================
     Software Engineering and Game Programming both carry `locked: true`
     below. This portfolio is being shared with people who are only there
     to look at the technical art work, so those two sections render as
     sealed placeholders instead of card grids.

     TO UNLOCK, either one or both:
       1. Delete the `locked: true` line from that category (and its
          `lockedNote`, if you don't want to keep the wording around).
       2. That's it. Reload. Nothing else needs changing.

     What `locked: true` currently does, all of it handled in js/work.js:
       - the section renders as a header plus `lockedNote`, with no cards
       - its projects are unreachable, including by #work/<id> deep link
       - the section sorts to the bottom of the page, and its filter-bar
         entry shows a padlock instead of a project count
       - the "All" count covers only unlocked projects
     Unlocking reverses every one of those automatically. The projects
     underneath are untouched and still complete — nothing was deleted to
     lock them, so no content needs restoring.
     ====================================================================== */

  categories: [
    {
      id: 'software',
      label: 'Software Engineering',
      blurb: 'Full-stack and applied systems work.',
      hidden: true,   // not shown at all; delete this line to bring back the locked placeholder
      locked: true,
      lockedNote: 'Being reworked — not part of this preview.'
    },
    {
      id: 'games',
      label: 'Game Programming',
      blurb: 'Gameplay systems, tooling, and shipped titles.',
      hidden: true,   // not shown at all; delete this line to bring back the locked placeholder
      locked: true,
      lockedNote: 'Being reworked — not part of this preview.'
    },
    {
      id: 'graphics',
      label: 'Graphics / Technical Art',
      blurb: 'Shaders, GPU compute, and real-time rendering.'
    }
  ],

  projects: [

    /* ---------------------------------------------------------------- games */

    {
      id: 'unsent',
      category: 'games',
      title: 'Unsent',
      summary: 'A 3D platformer built in Unreal Engine. I led the programming team on the prototype that secured our initial funding.',
      year: '2024 — 2025',
      role: 'Lead Programmer & Technical Artist',
      org: 'SlimeWare Games',
      stack: ['Unreal Engine', 'C++', 'Blueprint', 'Jira', 'Perforce'],
      featured: true,
      links: [{ label: 'Steam page', href: 'https://store.steampowered.com/app/3621930/Unsent/' }],
      // cover: { src: 'img/projects/covers/unsent-1200.jpg', alt: 'Unsent gameplay', fit: 'cover', focal: '50% 45%' },
      body: [
        { type: 'h', text: 'Overview' },
        {
          type: 'p',
          text: 'I started my time at **SlimeWare** as the leader of a small programming team building a prototype for what would become *Unsent*, a 3D platformer developed in Unreal Engine. The success of this prototype was instrumental in securing our initial funding and laid the foundation for the company’s growth.'
        },
        {
          type: 'p',
          text: 'I was Lead Programmer and Technical Artist from April 2024 to May 2025. That meant gameplay code and tools at first, and later a lot of performance work. The tech art side has its own write-up, *The Graphics / Technical Art of Unsent*.'
        },
        { type: 'h', text: 'Role & Responsibilities' },
        {
          type: 'ul',
          items: [
            'Programmed and implemented *Unsent*’s core gameplay systems in Unreal Engine using Blueprints and C++',
            'Built tools to streamline implementation for design and writing teams',
            'Set up and managed version control and pipelines for builds',
            'Facilitated technical planning meetings and cross-discipline discussion',
            'Utilized agile concepts and managed Jira tickets for the engineering team'
          ]
        }
      ]
    },

    {
      id: 'cie-optimization',
      category: 'graphics',
      hidden: true,   // delete to show this page again
      title: 'Shader Optimization at the Center for Israel Education',
      summary: 'Refactored legacy shaders to boost real-time rendering performance by 31% on resource-constrained hardware.',
      year: '2024 — 2025',
      role: 'Graphics & Optimization Engineer Intern',
      org: 'Center for Israel Education',
      stack: ['HLSL', 'RenderDoc', 'Optimization'],
      body: [
        { type: 'h', text: 'Overview' },
        {
          type: 'p',
          text: 'From December 2024 to July 2025 I was a graphics and optimization intern at the Center for Israel Education. The project had to run on resource-constrained hardware, and legacy shaders written by a previous engineer were holding the frame rate back.'
        },
        { type: 'h', text: 'What I did' },
        {
          type: 'ul',
          items: [
            'I stepped through a frame in RenderDoc and found the legacy shaders sampling four textures per pixel. Three of them were grayscale masks.',
            'I packed those three masks into the R, G and B channels of one texture, which halved the texture samples per pixel for everything using those shaders.',
            'I wrote the fix up with the team leads and helped turn it into asset performance guidelines, so new content wouldn’t bring the problem back.'
          ]
        },
        { type: 'h', text: 'Results' },
        {
          type: 'ul',
          items: [
            'Rendering performance went up 31%, measured on the target hardware.'
          ]
        }
      ]
    },

    {
      id: 'game-jams',
      category: 'games',
      title: 'Game Jams',
      summary: 'Games built end-to-end under 48-hour constraints. Rapid scoping, rapid shipping.',
      year: '2024 — Present',
      role: 'Programmer',
      stack: ['Unity Engine', 'C#', 'HLSL'],
      cover: {
        src: 'img/projects/Roof-Access.png',
        small: 'img/projects/covers/Roof-Access-640.jpg',
        alt: 'Roof Access, a Doom-like FPS',
        // the source is only 315px wide — 'contain' shows it whole rather
        // than upscaling a crop, and the blurred backdrop fills the frame
        fit: 'contain'
      },
      body: [
        {
          type: 'p',
          text: 'Game jams are rapid development events where a playable game is built in 24–72 hours. They are the fastest feedback loop I know of for scoping, prioritising, and shipping something complete under a hard deadline.'
        },
        {
          type: 'entries',
          items: [
            {
              title: 'Roof Access',
              event: 'Clark IGDA February Frenzy 2024',
              date: 'February 2024',
              blurb: 'A Doom-like FPS made in 48 hours.',
              tags: ['Unity', 'C#', 'HLSL'],
              image: {
                src: 'img/projects/Roof-Access.png',
                alt: 'Roof Access gameplay',
                fit: 'contain'
              },
              links: [
                // { label: 'Play', href: 'https://itch.io/...' },
                // { label: 'Source', href: 'https://github.com/...' }
              ]
            }
            /* Add the next jam by copying the object above. */
          ]
        }
      ]
    },

    /* ------------------------------------------------------------- graphics */

    {
      id: 'unsent-tech-art',
      category: 'graphics',
      title: 'The Graphics / Technical Art of Unsent',
      summary: 'Two optimization passes that got a physics platformer to a locked 60 FPS: a geometry rebuild around instancing and HLOD proxies, and a move off fully dynamic lighting onto a hybrid bake.',
      year: '2024 — 2025',
      role: 'Lead Programmer & Technical Artist',
      org: 'SlimeWare Games',
      featured: true,
      links: [{ label: 'Steam page', href: 'https://store.steampowered.com/app/3621930/Unsent/' }],
      stack: ['Unreal Engine 5.4', 'Unreal Insights', 'RenderDoc', 'GPU Lightmass', 'Technical Art'],
      cover: {
        src:   'img/projects/covers/unsent-cover.jpg',
        alt:   'Unsent key art — a heart-headed mailman running through a warehouse of boxes',
        fit:   'contain',
        ratio: '460 / 215'
      },

      posts: [

        {
          id: 'level-optimization',
          title: 'Optimizing a level in Unsent',
          dek: 'Every box in the yard was its own draw call. There were a lot of boxes.',
          body: [
            {
              type: 'p',
              text: 'Unsent is a physics platformer, so framerate isn’t a comfort feature. When frame time wobbles, jumps land differently than the player expected and they blame the controls. Getting the whole game to a stable 60 on the Steam Deck, our minimum target, and on consoles meant profiling every level and fixing whatever that particular level was doing wrong.'
            },
            {
              type: 'p',
              text: '**My part:** I led this pass, from setting up the profiling to rebuilding the geometry.'
            },
            {
              type: 'p',
              text: 'The mailman license obstacle course was the worst of them, which makes it the useful one to write about. This level is covered in stacked boxes, pallet bridges, and a floor covered in garbage bag which is nice to look at but very expensive to draw.'
            },
            {
              type: 'image',
              src: 'img/projects/covers/unsent-cardboard-yard-1200.jpg',
              alt: 'The Cardboard Yard — the player standing on a box surrounded by stacked cardboard walls, pallet bridges and scattered garbage bags',
              caption: 'The Cardboard Yard. Every box, plank and garbage bag in this shot started out as its own draw call.',
              fit: 'cover'
            },

            { type: 'h', text: 'Under the hood' },
            {
              type: 'p',
              text: 'First I needed captures I could repeat. I ran `stat unit` to find the worst spots, laid a camera spline through each one, and recorded Unreal Insights traces along the splines. That way every fix got measured on the exact same path. Insights and RenderDoc ended up describing the same problem from opposite ends.'
            },
            {
              type: 'ul',
              items: [
                '**Both threads were pinned.** Insights traces showed the Game Thread and Render Thread saturated, with occlusion culling and state setup burning most of the budget across thousands of individual box and trash bag actors.',
                '**Every prop was its own draw call.** Stepping through a frame in RenderDoc made the cause obvious. Each box, each pallet plank, each trash bag issued its own call, and the state changes between them stalled the GPU while the CPU fell behind trying to feed it.'
              ]
            },

            { type: 'h', text: 'Deep dive: HISM, HLODs, and culling' },
            {
              type: 'p',
              text: 'Almost everything in the yard is the same handful of meshes repeated, which is the good news, because Unreal already has answers for repetition. I rebuilt the level’s geometry around three of them, in this order:'
            },
            {
              type: 'steps',
              items: [
                {
                  title: 'Instanced the repeated clutter',
                  text: 'The trash bags and the tiling cardboard floor became Hierarchical Instanced Static Mesh components. That collapsed hundreds of separate draw calls into a handful of instanced batches, and hardware distance culling came along for free.'
                },
                {
                  title: 'Merged the background into HLOD proxies',
                  text: 'The cardboard walls around the perimeter and the city buildings behind them never change from where the player stands. Unreal’s HLOD system merges those clusters into single proxy meshes with atlased textures, which cut polygon count and draw calls for everything in the distance.'
                },
                {
                  title: 'Culled the small debris early',
                  text: 'Cull Distance Volumes stop the trash bags and box fragments from rendering past a set threshold. The player is looking at the jump in front of them, not at a bag thirty meters back, so nobody has ever caught the pop.'
                }
              ]
            },

            { type: 'h', text: 'Results' },
            {
              type: 'ul',
              items: [
                '**Draw calls fell by roughly 4x** across the courtyard, which took the Render Thread out of the bottleneck entirely.',
                '**Triangle count halved** on the wide camera angles, almost all of it from the HLOD proxies sitting in the background.',
                '**The level holds 60 FPS**, and the platforming got back the responsiveness it needed.'
              ]
            },
            {
              type: 'p',
              text: 'None of this is clever. It’s the standard Unreal toolset applied in a sensible order, and the only reason we knew which order was the profiling. The real win is that once the Cardboard Yard was sorted we had a pipeline, and every other level in Unsent got the same treatment without the guesswork.'
            },
            {
              type: 'p',
              text: 'One thing didn’t stick. Artists kept dropping new props in as individual actors, and a doc reminding them to instance only helped so much. If I did it again, I’d write a check that flags repeated props that aren’t instanced instead of relying on people to remember.'
            }
          ]
        },

        {
          id: 'hybrid-baked-lighting',
          title: 'Hybrid baked lighting in Unsent',
          dek: 'We built the game on fully dynamic lighting, then had to undo that decision without losing the look.',
          body: [
            {
              type: 'p',
              text: 'Unsent is going for something in the neighborhood of *Psychonauts*: saturated, exaggerated, obviously not trying to be realistic. We started in Unreal 5.4 with fully dynamic lighting because it meant never waiting on a bake, and for a while that was the right call. Then the levels grew into large connected hubs and the framerate went with them, well short of 60 on the Steam Deck.'
            },
            {
              type: 'p',
              text: '**My part:** I did the profiling and pitched the hybrid bake. The art team wanted to see it before agreeing, so I put together a demo. I also built the light-baking tool further down.'
            },
            {
              type: 'p',
              text: 'The question was how much of the look we would have to trade away. The answer turned out to be none of it.'
            },

            { type: 'h', text: 'Under the hood' },
            {
              type: 'p',
              text: 'Profiling across the whole game kept landing on the same two costs.'
            },
            {
              type: 'ul',
              items: [
                '**Shadow depth was eating the frame.** Cascaded Shadow Maps were being recalculated every frame for thousands of environment pieces that hadn’t moved since the day we placed them.',
                '**The point lights stacked up.** Stylized levels want a lot of small lights to pick the platforming route out of the scene, and evaluated dynamically they overlapped into real overdraw.'
              ]
            },

            { type: 'h', text: 'Deep dive: the hybrid bake' },
            {
              type: 'p',
              text: 'Almost none of our geometry moves. The ground, the towers, and the big obstacles are all static, and we were paying real-time shadow cost on every one of them. So we moved the game onto Unreal 5.4’s GPU Lightmass and split the lighting in two.'
            },
            {
              type: 'steps',
              items: [
                {
                  title: 'Core lights went from `Movable` to `Stationary`',
                  text: 'The primary directional light and the level point lights now bake soft shadows and global illumination into the static geometry once, instead of projecting them every frame.'
                },
                {
                  title: 'Dynamic shadows are reserved for things that actually move',
                  text: 'The player and the moving physics props still cast Cascaded Shadow Maps. The stationary lights blend those over the baked environment, so a moving object still reads as grounded.'
                },
                {
                  title: 'Volumetric Lightmaps keep dynamic objects in the same world as the level',
                  text: 'Dialing in the Volumetric Lightmap density means the protagonist and the props pick up the level’s bounce color from 3D light probes as they move, rather than from real-time raycasting.'
                }
              ]
            },
            {
              type: 'p',
              text: 'Getting the bake to look right took longer than switching to it. Most of the problems traced back to Unreal’s auto-generated lightmap UVs. The padding between UV islands was too small for the resolution a mesh actually baked at, so light bled across seams and shadows came out blotchy. And checking a fix meant rebuilding the whole level.'
            },
            {
              type: 'video',
              src: 'video/unsent-lightmap-tool.mp4',
              poster: 'img/projects/covers/unsent-lightmap-tool-poster.jpg',
              ratio: '1280 / 622',
              wide: true,
              caption: 'An editor utility widget I built for the lighting pass. Select one mesh, override its lightmap resolution, and test bake just that mesh instead of rebuilding the level, with Unreal’s Lightmap Density view mode showing the result immediately. Here the plant pot goes from an average resolution of 16 to 64.'
            },

            { type: 'h', text: 'Keeping the grass' },
            {
              type: 'p',
              text: 'The outdoor level had a lot of grass, and one of our artists wanted to keep every blade of it. Cutting it would have made the space feel dead, and they weren’t wrong. But it was costing frame time on the Steam Deck, and smooth platforming came first. So I sat down with them, pulled up the profile so we were looking at the same numbers, and asked what the grass was actually doing for the scene.'
            },
            {
              type: 'p',
              text: 'Mostly it mattered near the player. We kept it, scaled the density with the game’s performance mode, and turned off the World Position Offset animation past a short distance. Grass in the background doesn’t need to sway. After that we started talking about cost earlier, before anyone sank a week into something.'
            },

            { type: 'h', text: 'Results' },
            {
              type: 'image',
              src: 'img/projects/covers/unsent-statgpu-before-1600.jpg',
              alt: 'stat gpu before the bake: 15.64 ms GPU total, with Shadow Depths at 2.94 ms, Shadow Projection at 1.12 ms and dynamic Lights at 0.71 ms',
              caption: 'Before, fully dynamic lighting: 15.6 ms GPU. Shadow Depths alone is 2.9 ms. RTX 3060 at 2K, editor capture.',
              fit: 'contain',
              ratio: '1600 / 940',
              wide: true
            },
            {
              type: 'image',
              src: 'img/projects/covers/unsent-statgpu-after-1600.jpg',
              alt: 'stat gpu after the hybrid bake: 9.34 ms GPU total, with Shadow Depths, Shadow Projection and Lights no longer in the top costs',
              caption: 'After the hybrid bake, same view: 9.3 ms GPU. Shadow Depths, Shadow Projection and dynamic Lights drop out of the list; distance fields rise about 1.6 ms. RTX 3060 at 2K, editor capture.',
              fit: 'contain',
              ratio: '1600 / 940',
              wide: true
            },
            {
              type: 'ul',
              items: [
                '**Shadow depth evaluation dropped by over 70%** across the major hub worlds.',
                '**The bake bought us art control we didn’t have before.** Lightmass let us push color bounce further than dynamic GI ever gave us, and that exaggerated bounce is most of what sells the look.',
                '**60 FPS, stable.**'
              ]
            },
            {
              type: 'p',
              text: 'Baked lighting gets treated as the old way of doing things, and going back to it after building the game dynamically felt like a step backwards right up until we saw the first bake. Keeping the static half cheap and spending the budget only on what genuinely moves turned out to be both faster and better looking.'
            }
          ]
        }

      ]
    },

    {
      id: 'forge-learn-metal',
      category: 'graphics',
      title: 'Forge: Learn Metal',
      summary: 'An iPad playground that teaches Apple’s Metal graphics API through a node-based shader editor, compiling MSL just-in-time. Winning entry, Swift Student Challenge 2026.',
      year: '2026',
      role: 'Solo Developer',
      org: 'Swift Student Challenge 2026 — Winner',
      stack: ['Swift', 'SwiftUI', 'Metal', 'MSL', 'iPadOS'],
      featured: true,
      cover: {
        src:   'img/projects/covers/forge-sandbox-1200.jpg',
        small: 'img/projects/covers/forge-sandbox-640.jpg',
        alt:   'The Forge node editor on iPad, wiring Time, Sine, UV and Fract nodes into a Combine RGB output',
        // a UI screenshot — 'contain' keeps the toolbar and preview intact,
        // and the native ratio means it fills the frame with no blurred bars
        fit:   'contain',
        ratio: '1200 / 833'
      },
      // links: [{ label: 'Watch the demo', href: 'https://...' }],
      body: [
        {
          type: 'p',
          text: 'Apple’s “Everyone Can Code” initiative had a massive impact on my own career path as a developer and technical artist. For the 2026 Swift Student Challenge, I wanted to pay that forward. My goal was to take one of the most notoriously intimidating aspects of graphics programming — writing shaders — and make it accessible and fun for students aged 10 to 15.'
        },
        {
          type: 'p',
          text: 'The result was *Forge: Learn Metal*, an interactive iPad app playground that teaches Apple’s Metal graphics API through a node-based shader editor. I’m incredibly honored that Forge was selected as a winning entry this year.'
        },

        { type: 'h', text: 'Under the Hood: Building a Real-Time Shader Playground' },
        {
          type: 'p',
          text: 'Building a visual scripting tool for the iPad requires balancing a complex data model with an intuitive, highly tactile user interface. I designed and built the core myself: the node graph, the MSL code generator, and the compile pipeline. Apple was open to AI assistance this year, so I used an agentic workflow where it saved me the most time. That was mostly the SwiftUI interface, which honestly isn’t my strong suit.'
        },
        {
          type: 'image',
          src: 'img/projects/covers/forge-ui-1200.jpg',
          alt: 'Level 2, Flowing Space, completed — UV and Time nodes wired into a Color Output, with a live preview',
          caption: 'The guided levels in dark mode. Completing Level 2, Flowing Space.',
          fit: 'contain',
          ratio: '1200 / 872'
        },
        {
          type: 'p',
          text: 'Before diving into the compiler logic, here is a high-level look at the core pillars of the app:'
        },
        {
          type: 'ul',
          items: [
            '**Tactile SwiftUI Interface:** The editor UI is built entirely in SwiftUI. To make the experience feel premium and responsive, I implemented custom Bezier wires for connecting nodes, frosted-glass visual effects, and layered haptic feedback to ground the interactions.',
            '**Robust MVVM Architecture:** Managing state between a visual node graph and a live-rendering Metal view is tricky. A strict MVVM data model ensures that the dynamic UI updates remain perfectly synced with the underlying shader logic without dropping frames.',
            '**Strict Size Constraints:** The Swift Student Challenge requires playgrounds to remain under 25 MB. To achieve this, Forge relies entirely on real-time generative capabilities — there are zero pre-compiled assets taking up space.'
          ]
        },

        { type: 'h', text: 'Deep Dive: The MSL Generation Pipeline' },
        {
          type: 'p',
          text: 'The biggest technical hurdle in building Forge was ensuring that the visual node graph could be translated into performant, executable code in real-time without introducing UI stutter. Because I couldn’t rely on bundling pre-compiled `.metallib` files for every possible node combination, Forge acts as a Just-In-Time (JIT) compiler for custom Metal shaders.'
        },
        {
          type: 'p',
          text: 'Here is the step-by-step pipeline of how a user’s node network becomes a rendering pipeline:'
        },
        {
          type: 'steps',
          items: [
            {
              title: 'Evaluating the Directed Acyclic Graph (DAG)',
              text: 'At the data model level, the visual nodes are represented as a DAG. When the user modifies a connection, the architecture triggers a topological sort. The generator traverses the graph starting from the terminal output node and works backward, resolving dependencies to establish a strict execution order. This ensures that every input a node requires has been calculated before that node’s operation is written.'
            },
            {
              title: 'Assembling the MSL Boilerplate',
              text: 'Before writing the custom logic, the generator constructs the necessary Metal boilerplate. This includes standard includes, namespace declarations, and the vertex and fragment struct definitions. Because Forge focuses heavily on fragment manipulation, the vertex shader is a static string injected at the top of the file, providing standardized UV coordinates and position data.'
            },
            {
              title: 'Injecting Node Operations',
              text: 'With the execution order resolved, the generator iterates through the sorted nodes to build the fragment function body. Each node in the graph maps to a specific string template. As the generator iterates, it assigns a unique identifier to every node’s output to prevent scope collisions. For example, a Time node feeding into a Sine node looks like this under the hood:',
              lang: 'MSL',
              code: [
                '// Generated MSL snippet',
                'float out_node1 = uniforms.time;',
                'float out_node2 = sin(out_node1);'
              ].join('\n'),
              after: 'These intermediate variables are seamlessly passed down the graph until they are packed into the final `half4` return value.'
            },
            {
              title: 'Asynchronous JIT Compilation',
              text: 'Once the complete MSL string is assembled, it is passed to the `MTLDevice` using `makeLibrary(source:options:completionHandler:)`. Because compiling text into intermediate representation (IR) is computationally expensive, this process happens asynchronously on a background thread. If the compilation succeeds, the new `MTLRenderPipelineState` is swapped into the main rendering loop on the next frame. If the user creates an invalid graph, compilation fails gracefully, and the UI retains the last known good state.'
            }
          ]
        },
        {
          type: 'p',
          text: 'By keeping the generation purely string-based and offloading compilation to background threads, the SwiftUI layer remains entirely decoupled from the rendering pipeline. The result is a tactile, 60 FPS editing experience where users see their math visually manifest on screen the moment they snap a wire into place.'
        },
        {
          type: 'p',
          text: 'The main thing I learned about AI tools: don’t let them test their own work. Its tests passed and still missed real interactions, so I ended up testing the tricky cases by hand.'
        },

        { type: 'h', text: 'Sparking Creativity' },
        {
          type: 'p',
          text: 'To give students an immediate sense of what they can accomplish, I included several sandbox presets. My favorites are the *Flowing Grid* and the *Techno Aurora*, which allow users to see how combining just a few mathematical nodes can produce mesmerizing, real-time visual effects.'
        },
        {
          type: 'image',
          src: 'img/projects/covers/forge-sandbox-1200.jpg',
          alt: 'Level 5 Sandbox with every node unlocked and the demo presets along the top',
          caption: 'Level 5, Sandbox — all nodes unlocked, with the built-in demo presets across the top.',
          fit: 'contain',
          ratio: '1200 / 833'
        },

        { type: 'h', text: 'Taking it to Apple Park' },
        {
          type: 'p',
          text: 'Winning the challenge culminated in attending WWDC26 at Apple Park. Having the opportunity to showcase Forge directly to Apple’s engineers — including members of the Metal and Liquid Glass teams — was an unforgettable experience. Getting their feedback and validating the architecture of my dynamic MSL generator gave me invaluable insights that I’m already carrying forward into my technical art career and my work at Red Rabbit Games.'
        },
        {
          type: 'image',
          src: 'img/projects/covers/forge-wwdc-1200.jpg',
          alt: 'Max Miller standing beneath the WWDC26 sign at Apple Park',
          caption: 'At Apple Park for WWDC26.',
          fit: 'contain',
          ratio: '3 / 4'
        },
        {
          type: 'p',
          text: 'Writing Forge was a reminder of why I love graphics programming: at the intersection of heavy math and low-level code, you can build tools that feel like pure magic.'
        }
      ]
    },

    {
      id: 'reel-tiny',
      category: 'graphics',
      title: 'The Graphics / Technical Art of Reel Tiny',
      summary: 'Two shader systems and a pipeline tool for a fishing game: glass that genuinely magnifies what is behind it, one master material that skins every fish species, and a Maya validator that catches rig mismatches before they reach Unity.',
      role: 'Lead Programmer & Technical Artist',
      org: 'Red Rabbit Games',
      year: '2025 — 2026',
      stack: ['Unity 6', 'URP', 'HLSL', 'Maya (Python)', 'Technical Art'],
      cover: {
        src:   'img/projects/covers/reel-tiny-cover.jpg',
        alt:   'Reel Tiny key art — a small creature fishing from a wooden dock',
        fit:   'contain',
        ratio: '616 / 353'
      },
      links: [{ label: 'Steam page', href: 'https://store.steampowered.com/app/4194890/Reel_Tiny/' }],

      posts: [

        {
          id: 'glass',
          title: 'Building a lens instead of faking one: the glass shader in Reel Tiny',
          dek: 'URP gives you transparency for free. What it doesn’t give you is optics.',
          body: [
            {
              type: 'p',
              text: 'Glass bottles are among the many human items that make up the world of Reel Tiny. The art team asked for a fun-house feel on the glass. I heard “distortion,” so my first pass warped the background based on the viewing angle. I showed it to them and it wasn’t what they meant. Once I asked for references it clicked: they wanted the glass to magnify what’s behind it, the way real curved glass does, instead of reading as tinted plastic with a shine on it. These days I ask for references before I build anything.'
            },
            {
              type: 'p',
              text: 'Magnification sounds like a small ask. URP gives you transparency for free. What it doesn’t give you is optics, and it turned out my distortion approach couldn’t produce real magnification at all. That failure taught me more than a success would have.'
            },

            { type: 'h', text: 'Under the hood' },
            {
              type: 'ul',
              items: [
                '**Manual scene compositing instead of hardware alpha blending.** The pass uses `Blend One Zero` and builds its final color entirely from `SampleSceneColor` calls, so the GPU’s blend unit does nothing and the shader has full control over what ends up on screen.',
                '**Depth writes on a transparent-queue object.** The glass writes `ZWrite On` even though it’s tagged `Queue = Transparent`, because a jar sitting in front of something still needs to occlude it, not just be visually see-through.',
                '**A lens-center projection instead of a normal-offset distortion.** The shader treats the object’s own pivot as the optical center of a lens and derives magnification from that, which is a fundamentally different trick than the surface-normal UV offset most stylized refraction shaders reach for.',
                '**View-space normal decomposition for the prismatic split.** The same normal that drives magnification’s edge falloff is reused to drive a horizontal chromatic split, so one vector does two jobs instead of sampling extra data.'
              ]
            },

            { type: 'h', text: 'Deep dive: how the lens actually works' },
            {
              type: 'p',
              text: 'The obvious way to fake refraction is to offset the screen-space sample UV by the surface normal. It’s the standard trick, and I tried it first. It doesn’t work for magnification, because the offset is bounded by how far the normal can tilt away from the camera, roughly ±0.7 in view space. Crank the strength slider as high as you want and you just hit that wall over and over. There’s a comment block in the shader recording this exact failure, because I didn’t want to rediscover the same dead end the next time I opened the file.'
            },
            {
              type: 'p',
              text: 'The fix was to stop treating distortion as an offset and start treating it as a projection. Here’s the pipeline the `ForwardLit` pass runs every frame:'
            },
            {
              type: 'steps',
              items: [
                {
                  title: 'The vertex stage finds the object’s own pivot in screen space',
                  text: '`GlassPassVertex` projects the object-space origin, `(0, 0, 0)`, through the full transform chain and stores the result as `lensCenter`. Every vertex on the mesh shares that same object-space origin, so the value is constant across the whole surface and effectively free to interpolate.'
                },
                {
                  title: 'Magnification comes from scaling distance-from-center, not shifting it',
                  text: 'Each fragment measures its own screen UV as a vector away from `lensCenter`, then divides that vector by `_MagnificationFactor` before sampling the scene:',
                  lang: 'HLSL',
                  code: [
                    'float2 screenUV   = inputData.normalizedScreenSpaceUV;',
                    'float2 lensCenter = input.lensCenter;',
                    'float2 dir        = screenUV - lensCenter;',
                    'float2 magUV      = lensCenter + dir / max(_MagnificationFactor, 1.0);'
                  ].join('\n'),
                  after: 'Shrinking the region you’re sampling from is literally what a converging lens does. There’s no ceiling on it the way there was with the normal-offset version: set the factor to 3 and the background reads three times larger, set it to 6 for the deliberately absurd oversized-fishbowl look, and it still holds together at either extreme.'
                },
                {
                  title: 'A second, independent effect adds the chromatic split you get from thick curved glass',
                  text: 'The view-space normal drives a small aberration offset plus a horizontal split term, and the shader samples the scene twice, once shifted each direction, blending the two based on how steeply the surface curves away from the camera. Flat regions near the lens center stay a single clean sample; the rim, where real glass would actually split light, gets the full effect.'
                },
                {
                  title: 'Body tint is a lerp against the refracted image, not a multiply',
                  text: 'Multiply was my first instinct, and it made the whole jar read as dark and murky, which isn’t what tinted glass looks like at all. Lerping toward a tinted copy keeps the brightness while still carrying color.'
                },
                {
                  title: 'Fresnel decides how much specular response shows on top of the refracted background, and it’s added rather than blended in',
                  text: 'Lerping toward the lit PBR result was the second dead end here: it made the edges go dark for the same reason the multiply did. Adding the specular contribution on top, weighted by fresnel, keeps the background visible everywhere while still putting a bright highlight ring right at the silhouette edge, where real glass shows total internal reflection.'
                }
              ]
            },
            {
              type: 'p',
              text: 'Two setup details outside the math matter just as much. `Blend One Zero` means the pass isn’t relying on the hardware blend unit at all; the shader composites everything itself. And writing depth despite the transparent queue tag means a jar in front of the fish tank actually blocks what’s behind it instead of just layering color over it.'
            },

            { type: 'h', text: 'What this gets me in practice' },
            {
              type: 'p',
              text: 'A single glass material with three sliders — magnification, aberration strength, and split amount — covers everything from a nearly invisible bait jar to the comically oversized fishbowl effect, without a separate shader variant for either look. Nobody playing the game is going to know it’s a lens-center projection instead of a real refraction pass. They’re just going to notice that the fish inside looks bigger than it has any right to, which was the entire point.'
            },
            {
              type: 'video',
              provider: 'youtube',
              id: 'UgykjjjBzCc',
              ratio: '9 / 16',
              caption: 'Exactly the reaction it was built for — a streamer catching the bottle bending the scene behind it, live.'
            },

            { type: 'h', text: 'Where this goes next' },
            {
              type: 'p',
              text: 'The lens-center trick isn’t specific to jars. Anything that needs to look like it’s bending light without an actual refraction pass behind it — bubbles, lures, maybe a bobber sitting at the waterline — can reuse the same projection with different tuning. Writing this by hand instead of reaching for a prebuilt refraction node took longer up front, mostly because of the two dead ends along the way. But I don’t think either failure would have surfaced, or gotten fixed as clearly, inside a black-box shader graph node. Sometimes the slower route is the one that actually teaches you why the effect works.'
            }
          ]
        },

        {
          id: 'master-shader',
          title: 'One shader, every fish: the master shader behind Reel Tiny',
          dek: 'One flexible material a texture artist can reskin without ever opening HLSL.',
          body: [
            {
              type: 'p',
              text: 'Reel Tiny has a lot of fish species, and I was never going to hand-author a bespoke shader graph for each one. What I wanted instead was one flexible material that a texture artist could reskin without ever opening HLSL, and that could also handle the specific thing this game needed: the moment a fish clears the water and actually resolves into a fully detailed creature in front of you. That second part is the reason I ended up writing `StylizedMasterShader` from scratch instead of grabbing something off the Asset Store.'
            },
            {
              type: 'p',
              text: 'There was another reason. Both of our artists came from Unreal, where they were used to packed stacked maps and roughness. Unity’s Lit shader wants smoothness instead. I didn’t want to retrain them, so I made the master shader take textures the Unreal way, and it became the standard material for the game’s environment art. This post is about the fish because that’s where it does the most work.'
            },

            { type: 'h', text: 'Under the hood' },
            {
              type: 'ul',
              items: [
                '**A stacked-map workflow, Unreal-style.** Metallic, ambient occlusion, curve detail, and roughness all live in one RGBA texture instead of four separate ones, so a fish material costs one extra sample, not four.',
                '**Two tint colors sharing one texture.** A grayscale mask decides how much of each tint applies per pixel, so every color morph of a species reuses the same albedo map instead of needing its own.',
                '**A shader property driven straight from gameplay code.** `_RevealAmount` isn’t just an inspector slider. `FishMaterialTransitionAnimator` sets it every frame while a catch resolves, so the fish’s own material does the “materializing out of the water” animation instead of a separate VFX layer doing it for show.',
                '**Full Unity 6 URP pass coverage.** Forward, GBuffer, depth-only, depth-normals, and motion vectors are all implemented, so the shader works in both the forward and deferred paths without a second shader to maintain later.'
              ]
            },

            { type: 'h', text: 'Deep dive: the reveal system' },
            {
              type: 'p',
              text: 'The interesting design problem wasn’t the PBR math — URP hands you most of that for free through `UniversalFragmentPBR`. It was making one float, `_RevealAmount`, believably control the difference between “flat underwater silhouette” and “fully lit fish,” across every surface property at once, not just opacity. Here’s what happens per pixel in `InitializeStylizedSurfaceData`:'
            },
            {
              type: 'steps',
              items: [
                {
                  title: 'Base color starts as a blend, not a straight texture sample',
                  text: 'The albedo texture is sampled and multiplied by `_BaseColor` as usual, but the result is lerped against `_UnderwaterColor`, a flat fallback tint, using `_RevealAmount` as the blend factor. At `RevealAmount = 0` the fish is a flat silhouette. At `1` it’s the textured material.'
                },
                {
                  title: 'Tinting happens as two lerps toward white, then multiplied together, then folded into that same reveal blend',
                  text: '`_Tint1` covers the area the tint mask leaves unmasked, `_Tint2` covers the masked area, and multiplying the two lets an artist paint one grayscale mask and get a two-tone recolor on any species for free. This is the actual code:',
                  lang: 'HLSL',
                  code: [
                    'half3 texturedColor = albedoAlpha.rgb * _BaseColor.rgb;',
                    'half3 baseColor = lerp(underwaterColor, texturedColor, revealAmount);',
                    '',
                    'half tintMask = SAMPLE_TEXTURE2D(_TintMask, sampler_TintMask, uv).r;',
                    'half3 tint1 = lerp(half3(1, 1, 1), _Tint1.rgb, 1.0 - tintMask);',
                    'half3 tint2 = lerp(half3(1, 1, 1), _Tint2.rgb, tintMask);',
                    'half3 tintMultiplier = lerp(half3(1, 1, 1), tint1 * tint2, revealAmount);',
                    '',
                    'outSurfaceData.albedo = baseColor * tintMultiplier;'
                  ].join('\n'),
                  after: 'Notice that `tintMultiplier` itself lerps toward neutral white as `revealAmount` drops. The tint doesn’t just fade out with everything else — it’s woven into the same reveal timeline as the base color, so a fish never spends time looking like a flat-colored shape with full tint applied. That mismatch was the first thing that looked wrong when I had reveal and tint as two unrelated systems, and tying them to the same factor fixed it in one line.'
                },
                {
                  title: 'The stacked map decodes into metallic, AO, curve detail, and roughness from a single sample',
                  text: 'Each channel gets its own intensity slider so an artist can push one without repainting the texture.'
                },
                {
                  title: 'Every one of those channels is also scaled by `_RevealAmount`',
                  text: 'Metallic, AO strength, curve, and roughness remap all lerp toward their flat defaults as the reveal drops. This is what sells the transition as a material change instead of a fade-to-black: the surface loses detail the way something looks before it’s fully resolved out of murky water, not just dimmer.'
                },
                {
                  title: 'The normal map gets the same treatment',
                  text: 'A flat `(0, 0, 1)` tangent-space normal stands in for “no detail yet” and lerps into the real normal map as the reveal climbs, so specular highlights sharpen in gradually instead of popping on.'
                },
                {
                  title: '`_RevealAmount` lives in a `MaterialPropertyBlock`, not the shared material',
                  text: '`FishMaterialTransitionAnimator` drives it per fish instance from script. This is the part I like most about the whole system: the big reveal moment when you land a fish isn’t a particle effect layered on top of the model, it’s the fish’s actual PBR material animating itself into existence, one float at a time.'
                }
              ]
            },

            { type: 'h', text: 'What this gets me in practice' },
            {
              type: 'p',
              text: 'Every fish species in the game ships as one albedo texture, one packed stacked map, and two tint colors, and that’s it — no per-species shader variants and no separate reveal VFX to keep synced with the catch animation. I didn’t originally write the underwater/revealed lerp to be a showpiece. It started as a cheap way to hide texture pop-in while a fish streamed in, and it ended up being the best-looking three seconds in the whole catch sequence, which is a nice example of a technical fix accidentally becoming the feature.'
            },

            { type: 'h', text: 'Where this goes next' },
            {
              type: 'p',
              text: 'The deferred-path support was built before I actually needed it, on the bet that switching render paths later shouldn’t mean rewriting the fish shader from scratch. I’d like to eventually drive a second material property the same way `_RevealAmount` is driven — maybe a wetness or bruise term that reacts to how a fight went — using the exact same “script sets one float, the whole surface responds” pattern. Once you have one property doing real work like this, it’s hard not to look for the next one.'
            }
          ]
        },

        {
          id: 'joint-validator',
          title: 'Catching rig mismatches before they reach Unity: a joint-name validator in Maya',
          dek: 'Two contractors, two countries, and a skeleton that kept not matching its animations.',
          body: [
            {
              type: 'p',
              text: 'Reel Tiny’s rigger and animator were both contractors, living in different countries with a time difference and a language barrier between them. One problem kept coming back. The joint names on the rigger’s skeleton didn’t match what the animator’s clips expected, and we usually found out once the FBX was already in Unity. Fixing it meant another round of messages and calls across time zones.'
            },

            { type: 'h', text: 'Under the hood' },
            {
              type: 'ul',
              items: [
                'I wrote the naming standard before any code, so both contractors had one convention to work to and the tool had something concrete to check against.',
                'The tool is Python on `maya.cmds`. It walks the skeleton and pattern-matches every joint name against the standard.',
                'It runs inside Maya, before export, so a bad name gets caught before an FBX goes anywhere near Unity.',
                'It flags. It doesn’t fix. You get a list of the joints that are off, and the artist renames them.'
              ]
            },

            { type: 'h', text: 'Why flag instead of auto-rename' },
            {
              type: 'p',
              text: 'My first idea was to have it rename joints automatically, and I talked myself out of it. Some names were so far off that any match would have been a guess. A wrong guess is the worst outcome here, because it looks fine in Maya and only breaks once it’s in Unity. Auto-matching would also have meant editing the tool every time we added a character. And I liked that flagging made both contractors learn the standard. A tool that quietly fixes things doesn’t teach anyone anything.'
            },

            { type: 'h', text: 'What this got us in practice' },
            {
              type: 'p',
              text: 'Both of them used it for the rest of the project. It’s a small script, but it kept catching mismatches that would otherwise have turned into another cross-time-zone thread. If I took one thing away from it, it’s that a problem caught in Maya is a lot cheaper than the same problem caught in the engine.'
            },

            { type: 'h', text: 'Where this goes next' },
            {
              type: 'p',
              text: 'I keep thinking about how well this would work on environment content. Modular kits break in predictable ways: pivots off the snap point, dimensions off the grid, unfrozen transforms, badly named collision, material slots that don’t match the library. All of that can be checked before export. The one thing I’d add is a suggested fix, where the tool proposes the closest valid name and the artist accepts it with a click. Still a human decision, just less typing.'
            }
          ]
        }

      ]
    },

    {
      id: 'world-painter',
      category: 'graphics',
      title: 'World Painter',
      summary: 'A framework for performant real-time painting of 3D worlds in Unity. Finalist in the intercollegiate competition JoyArt 2025.',
      year: '2025',
      role: 'Technical Artist & Programmer',
      org: 'JoyArt 2025 Finalist',
      stack: ['HLSL', 'Unity Engine', 'Technical Art'],
      cover: {
        src: 'img/projects/covers/Shader1-1200.jpg',
        small: 'img/projects/covers/Shader1-640.jpg',
        alt: 'World Painter real-time painted 3D scene',
        fit: 'cover',
        focal: '50% 50%'
      },
      body: [
        { type: 'h', text: 'Overview' },
        {
          type: 'p',
          text: 'A framework for performant real-time painting of 3D worlds in Unity. Finalist in the intercollegiate competition JoyArt 2025.'
        },
        { type: 'video', provider: 'youtube', id: '3o5Y-kv9YiA', caption: 'Demo' },
        { type: 'video', provider: 'youtube', id: 'wp_gT76Jj68', caption: 'Technical breakdown' }
      ]
    },

    {
      id: 'audio-glitch-shader',
      category: 'graphics',
      title: 'Audio-Based Glitch Shader',
      summary: 'A shader that procedurally distorts meshes in time with an audio spectrum.',
      year: '2024',
      role: 'Shader Programmer',
      stack: ['HLSL', 'ShaderLab', 'Unity', 'Audio-Visual'],
      cover: {
        src: 'img/projects/covers/Shader2-1200.jpg',
        small: 'img/projects/covers/Shader2-640.jpg',
        alt: 'Mesh distorted by the audio glitch shader',
        fit: 'cover',
        focal: '50% 50%'
      },
      body: [
        { type: 'h', text: 'Overview' },
        {
          type: 'p',
          text: 'The Audio-Based Glitch Shader, written in ShaderLab and Cg/HLSL, distorts the rendering of a 3D model based on an audio spectrum. By manipulating UV coordinates and offsetting texture sampling, the shader creates a visually captivating synchronization with the audio, producing an immersive and dynamic experience.'
        },
        { type: 'video', provider: 'youtube', id: 'eYnMLclGtHo', caption: 'Demo' },
        { type: 'video', provider: 'youtube', id: 'PUKxRIbc1GQ', caption: 'Technical breakdown' }
      ]
    },

    {
      id: 'boids-compute',
      category: 'graphics',
      title: 'GPU Instanced BOIDs',
      summary: 'A wildlife simulation in Unity using compute shaders to school thousands of fish in real time. The same algorithm drives the background of this site.',
      year: '2024',
      role: 'Graphics Programmer',
      stack: ['HLSL', 'Compute Shaders', 'Unity', 'GPU Optimization'],
      cover: {
        src: 'img/projects/covers/Shader3-1200.jpg',
        small: 'img/projects/covers/Shader3-640.jpg',
        alt: 'Thousands of GPU-instanced fish schooling',
        fit: 'cover',
        focal: '50% 50%'
      },
      body: [
        { type: 'h', text: 'Overview' },
        {
          type: 'p',
          text: 'A wildlife simulation made in Unity that leverages compute shaders to mimic the behavior of schooling fish in real time. This project began as an experiment to demonstrate the superior throughput of GPU computation over multi-threading via the Data-Oriented Technology Stack (DOTS) for pure math workloads. It doubled as my introduction to compute shaders and to the BOIDs algorithm.'
        },
        { type: 'h', text: 'Code' },
        {
          type: 'p',
          text: 'This compute shader kernel updates each boid’s position and velocity from the three classic flocking behaviors — alignment, cohesion, and separation — using GPU parallelism to handle thousands of agents per frame.'
        },
        {
          type: 'code',
          lang: 'HLSL',
          code: [
            '[numthreads(256, 1, 1)]',
            'void CSMain(uint3 id : SV_DispatchThreadID)',
            '{',
            '    if (id.x >= _NumBoids) return;',
            '',
            '    Boid boid = Boids[id.x];',
            '    float3 position = boid.position;',
            '    float3 velocity = boid.velocity;',
            '',
            '    float3 alignment  = float3(0, 0, 0);',
            '    float3 cohesion   = float3(0, 0, 0);',
            '    float3 separation = float3(0, 0, 0);',
            '    int neighborCount = 0;',
            '',
            '    for (uint i = 0; i < _NumBoids; i++)',
            '    {',
            '        if (i == id.x) continue;',
            '',
            '        Boid other = Boids[i];',
            '        float3 offset = other.position - position;',
            '        float dist = length(offset);',
            '',
            '        if (dist < _PerceptionRadius)',
            '        {',
            '            alignment  += other.velocity;',
            '            cohesion   += other.position;',
            '            separation -= offset / (dist + 0.01);',
            '            neighborCount++;',
            '        }',
            '    }',
            '',
            '    if (neighborCount > 0)',
            '    {',
            '        alignment  = normalize(alignment / neighborCount) * _Speed;',
            '        cohesion   = normalize((cohesion / neighborCount - position)) * _Speed;',
            '        separation = normalize(separation / neighborCount) * _Speed;',
            '',
            '        float3 acceleration = (alignment * _AlignWeight',
            '                             + cohesion * _CohesionWeight',
            '                             + separation * _SeparationWeight);',
            '        velocity = normalize(velocity + acceleration) * _Speed;',
            '    }',
            '',
            '    position += velocity * _DeltaTime;',
            '',
            '    boid.position = position;',
            '    boid.velocity = velocity;',
            '    Boids[id.x] = boid;',
            '}'
          ].join('\n')
        }
      ]
    },

    /* ------------------------------------------------------------- software */
    /* These are placeholders. To turn one into a real project: delete the
       `status` line, write a `summary`, add a `cover`, and fill in `body`. */

    {
      id: 'software-mobile',
      category: 'software',
      status: 'wip',
      title: 'Mobile AI app',
      summary: 'In progress.',
      stack: ['React Native', 'AI', 'Mobile']
    },

    {
      id: 'software-dataviz',
      category: 'software',
      status: 'wip',
      title: 'Data visualization platform',
      summary: 'In progress.',
      stack: ['D3.js', 'React', 'Node.js']
    },

    {
      id: 'software-infra',
      category: 'software',
      status: 'wip',
      title: 'Cloud infrastructure',
      summary: 'In progress.',
      stack: ['AWS', 'Terraform', 'Docker']
    }

  ]
};
