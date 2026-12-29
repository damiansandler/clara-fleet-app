# 9. Website and case page

The prompts for Claude to build the [website](https://clara-fleet.up.railway.app) that presents the app, and the [case page](https://clara-fleet.up.railway.app/case/).

## The website

### A page that leads to the app
Asks for a page with the structure of Clara Fleet's and the look of clara.com, where "See demo" opens our app. It came with a screenshot.

**Prompt:**
> […]

**Result:** worked. Texts and drawings were made from scratch, and the page says it's a prototype and not an official product. What the app doesn't have for Mexico is shown as a next step.

### Languages, no password and some movement
Asks for Spanish and English, no password, no "Prototype" bar at the top and an animation like Clara's. Then, for Portuguese.

**Prompts:**
> […]

**Result:** worked. The site is in three languages, and "See demo" opens the app in the one the person was reading. The prototype notice moved to the footer.

### Two mistakes along the way

| What failed | What we changed |
|---|---|
| Claude pushed the site and the app together to a repository meant only for the site | We split them in two and replaced what had been pushed |
| The site said 5 fleets and 85 vehicles, and the app's start screen, 12 and 91 | The site was corrected in the three languages |

## The case page

### Everything in one place
Asks for an opinion on a very simple page with every deliverable, the goal, the problem and the solution.

**Prompt:** (excerpt)
> […]
>
> […]

**Result:** worked. At my request, "Try the app" leads to the site first, and not straight to the app.

### More life, then less detail
Asks for color and movement. After the preview, asks for a more general problem and solution.

**Prompts:**
> […]

**Result:** failed on the first proposal.
**What happened:** to add life, Claude drew the 322 fill-ups as dots, and three requests with their answers. It was too much detail for a page people skim.
**What we changed:** the problem and the solution became a single block, for any company with a fleet. Under the title there is an image of the app.

### Tell how it was built
Asks to add the story of how the case was built, checking first that we had the information and the links.

**Prompt:** (excerpt)
> […]
>
> […]

After the first version, it asks to set each finding apart from what was done:
> […]

**Result:** worked the second time. The first version mixed what was done with what was learned in the same paragraph. Now each lesson has its own block.
