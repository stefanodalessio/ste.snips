# ste.snips

## dependencies

After installing the package go to the extras menu and open the ste.snips.overview, here you find a list of the packages needed for some snippets to run.
The package already includes a collection of media pipe projects from [lysdexic-audio github](https://github.com/lysdexic-audio): face-landmarker, facemesh, hands-gesture-recognizer, hands-landmarker,object-detection, pose-landmarker. If you already have these installed in your Max library, you'll need take care about possible conflicts and decide which ones to keep.

![](snipsPreview.gif)

## Intro

ste.snips is a package for Max9, consisting of a collection of snippets designed to expedite and simplify your Max experience, with a focus on embodied interactivity and real-time audio-visual synergy.

Find some videos of patches built with the ste.snips here:
- [shaking my heads](https://www.youtube.com/watch?v=TAmbGvDeVtY)
- [duckFace improvisation](https://www.youtube.com/watch?v=dOpI2ajVjL0)
- [Amen hand-break](https://www.youtube.com/watch?v=CH11DIMfMSY)

There is a whole tutorial series based on these snippets: https://stefanodalessio.github.io/PLOC'

The primary goal of the ste.snips collection is to provide quick access and powerful tools for beginners who have never used Max and are unfamiliar with programming or Max-specific idioms, while also speeding up patching for seasoned users.

Most snippets are single subpatchers that, when opened, display a ready-to-use interface in a separate window located at the bottom right of your main monitor. This allows quick access to the interface for each specific snippet while maintaining a minimal and clean main patch.

Some snippets are more complex, while others are simple wrappers designed to offer a consistent user experience, especially for students. Credits for code contributions from [C74](https://cycling74.com/) and others can be found within the snippets and their descriptions.

## For Seasoned Max Users

I created these tools for my courses at art universities, prioritizing simplicity and ease of use over efficiency, precise terminology, and technical correctness. Most snippets dealing with timed events are synchronized with jit.world and are not sample-accurate.

All UI parameters within the snippets have specific scripting names, are pattr addressable, and automatically save their values when the patch is saved using the [ste.autosave] snippet.

Why Snippets and Not Abstractions?
I value long-term compatibility but also want the flexibility to improve my snippets without issues with old project. Snippets allow me to update and modify them without breaking old patches that rely on them.

## Special Thanks

To my students at the [Univ. of Applied Arts Vienna](https://dieangewandte.at/) ([APL](https://apl.uni-ak.ac.at/)) ([DK](https://digitalekunst.ac.at/)), [Kunst Uni. Linz](https://www.kunstuni-linz.at/) ([interface cultures](https://www.kunstuni-linz.at/en/studies/degree-programmes/interface-cultures/master-programme)) and [FH Salzburg](https://www.fh-salzburg.ac.at/) for testing the snippets over the years while working on their projects

To everyone whose code or patches are included in this snippet collection.

To [Klaus Obermaier](https://www.exile.at/) for introducing me to Max in 2009, teaching me about interactivity, and influencing many of the methods used in these snippets.

to Vienna's [MA7](https://www.wien.gv.at/kultur/abteilung/) for the support.

## latest changelogs

#### v0.1.3

- changes and improvements
	- ste.pixCam: now opens automatically (bug fix) and is horizontally flipped by default
	- ste.presetter: now works properly
	- ste.scenes: "recall_first_after_file_load" now works correctly
	- ste.getMovement: now works with texture input too!
	- ste.getBrightness: now works with texture input too!
	- ste.3dMeshwarp: added mask feather and feather curve
	- ste.cornerpin: new "attentive" toggle, makes handles turn ON and OFF together with snip window (default ON)

#### v0.1.2
- new snips
	- ste.hoverEdit: speeds up your snips life, press space bar while hovering on a ste.snippet to temporarily open its window and set values. By [Joshua Hank](https://github.com/Joshnt)
	- ste.presetter: stores and recalls 8 float values that can be mapped to parameters in other snippets, presets are interpolatable and are saved with the patch and also when exporting a snapshot
	- ste.connectFloat: cordlessly connects a value to an other
	- ste.scenes: has been streamlined and its scenes data are now saved within the patch snapshot (using the ste.files)
	- ste.freenect: snip wrapper for jit.freenect.grab, works on M-chip macs and kinects for xbox 360. Coded by [Jean-Marc Pelletier](https://github.com/jmpelletier), ARM version by [Aartcore](https://github.com/aartcore/)
	- ste.pixFxFlip: flips / mirrors  matrices and textures horizontally and vertically
	- ste.inOutScaleSlide: is a combination of inScale, outScale and slide, as a multi-snips snippet
- changes and improvements
	- ste.pixCam: added flipX and flipY toggles
	- ste.files: replaces ste.snapshots (AKA ste.autosave) and ste.folderPath as a single snippet
	- ste.inRange (also 2d, 3d): replaces ste.inBounds (also 2d, 3d)
	- ste.getBangsSpeed: replaces ste.bangSpeed
	- ste.ipLocal: replaces ste.localIp
	- ste.float: new scripting name, use it with ste.scenes for outside-snips, savable float values
