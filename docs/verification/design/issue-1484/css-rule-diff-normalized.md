served CSS rule count: base=1176 after=1197
(after が 21 多いのは、token 参照を含む class 名内の波括弧を「}」split が分割するための見かけ上の差分)

## BASE-ONLY (base にのみ存在するルール — 全て token 化で置換された literal 値ルール)

- `.--gutter_16px{--gutter: 16px`
- `.trs_background-color_150ms_ease\,_color_150ms_ease\,_border-color_150ms_ease\,_transform_150ms_ease\,_box-shadow_150ms_ease{transition:background-color .15s ease,color .15s ease,border-color .15s ease,transform .15s ease,box-shadow .15s ease`
- `.grid-tc_1fr_minmax\(0\,_min\(800px\,_100\%_-_var\(--gutter\)_\*_2\)\)_1fr{grid-template-columns:1fr minmax(0,min(800px,100% - 16px * 2)) 1fr`
- `.w_min\(800px\,_100\%_-_var\(--gutter\)_\*_2\){width:min(800px,100% - 16px * 2)`
- `.max-w_min\(800px\,_var\(--slide\)\,_100\%_-_2_\*_var\(--gutter\)\){max-width:min(800px,82%,100% - 2 * 16px)`
- `.md\:--gutter_24px{--gutter: 24px`
- `@media screen and (min-width:64rem){.lg\:--gutter_32px{--gutter: 32px`
- `.\[\&_\[data-work-color\]\]\:motionSafe\:trs_clip-path_320ms_cubic-bezier\(0\.55\,_0\,_0\.45\,_1\) [data-work-color]{transition:clip-path .32s cubic-bezier(.55,0,.45,1)`
- `.motionSafe\:\[\&_\[data-work-frame\]\:not\(\[data-btn-char\]\)\]\:trs_translate_260ms_cubic-bezier\(0\.22\,_1\.45\,_0\.36\,_1\) [data-work-frame]:not([data-btn-char]){transition:translate .26s cubic-bezier(.22,1.45,.36,1)`
- `.hover\:motionSafe\:\[\&_\[data-work-frame\]\:\:after\]\:anim_workColorSweep_520ms_cubic-bezier\(0\.55\,_0\,_0\.45\,_1\):is(:hover,[data-hover]) [data-work-frame]:after{animation:workColorSweep .52s cubic-bezier(.55,0,.45,1)`
- `.hover\:\[\&_\[data-work-color\]_img\]\:motionSafe\:trs_clip-path_520ms_cubic-bezier\(0\.55\,_0\,_0\.45\,_1\):is(:hover,[data-hover]) [data-work-color] img{transition:clip-path .52s cubic-bezier(.55,0,.45,1)`
- `@media(prefers-reduced-motion:reduce){.motionReduce\:hover\:op_0\.8:is(:hover,[data-hover]){opacity:.8`
- `.motionReduce\:hover\:bg-c_bg\.subtle:is(:hover,[data-hover]){background-color:#e0e0da`

## AFTER-ONLY (after にのみ存在するルール — 同値の token var 参照ルール)

- `.--gutter_\{spacing\.4\`
- `{--gutter: 16px`
- `.trs_background-color_\{durations\.control\`
- `_ease\,_color_\{durations\.control\`
- `_ease\,_border-color_\{durations\.control\`
- `_ease\,_transform_\{durations\.control\`
- `_ease\,_box-shadow_\{durations\.control\`
- `_ease{transition:background-color .15s ease,color .15s ease,border-color .15s ease,transform .15s ease,box-shadow .15s ease`
- `.grid-tc_1fr_minmax\(0\,_min\(\{sizes\.measure\`
- `\,_100\%_-_var\(--gutter\)_\*_2\)\)_1fr{grid-template-columns:1fr minmax(0,min(800px,100% - 16px * 2)) 1fr`
- `.w_min\(\{sizes\.measure\`
- `\,_100\%_-_var\(--gutter\)_\*_2\){width:min(800px,100% - 16px * 2)`
- `.max-w_min\(\{sizes\.measure\`
- `\,_var\(--slide\)\,_100\%_-_2_\*_var\(--gutter\)\){max-width:min(800px,82%,100% - 2 * 16px)`
- `.md\:--gutter_\{spacing\.6\`
- `{--gutter: 24px`
- `@media screen and (min-width:64rem){.lg\:--gutter_\{spacing\.8\`
- `{--gutter: 32px`
- `.\[\&_\[data-work-color\]\]\:motionSafe\:trs_clip-path_\{durations\.mask\`
- `_\{easings\.sweep\`
- `[data-work-color]{transition:clip-path .32s cubic-bezier(.55, 0, .45, 1)`
- `.motionSafe\:\[\&_\[data-work-frame\]\:not\(\[data-btn-char\]\)\]\:trs_translate_\{durations\.spring\`
- `_\{easings\.spring\`
- `[data-work-frame]:not([data-btn-char]){transition:translate .26s cubic-bezier(.22, 1.45, .36, 1)`
- `.motionSafe\:hover\:anim-dur_\{durations\.pop\`
- `:is(:hover,[data-hover]){animation-duration:.2s`
- `.hover\:motionSafe\:\[\&_\[data-work-frame\]\:\:after\]\:anim_workColorSweep_\{durations\.sweep\`
- `_\{easings\.sweep\`
- `:is(:hover,[data-hover]) [data-work-frame]:after{animation:workColorSweep .52s cubic-bezier(.55, 0, .45, 1)`
- `.hover\:\[\&_\[data-work-color\]_img\]\:motionSafe\:trs_clip-path_\{durations\.sweep\`
- `_\{easings\.sweep\`
- `:is(:hover,[data-hover]) [data-work-color] img{transition:clip-path .52s cubic-bezier(.55, 0, .45, 1)`
- `@media(prefers-reduced-motion:reduce){.motionReduce\:hover\:bg-c_bg\.subtle:is(:hover,[data-hover]){background-color:#e0e0da`
- `.motionReduce\:hover\:op_0\.8:is(:hover,[data-hover]){opacity:.8`
