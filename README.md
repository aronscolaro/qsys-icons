# Q-SYS Icons

[Open the online studio](https://aronscolaro.com/projects/icons/) · [Download the offline HTML](https://github.com/aronscolaro/qsys-icons/releases/latest/download/Q-SYS-Icons.html)

An English-language browser studio for designing animated Q-SYS UCI icons. Includes 2,275 searchable Lucide icons, 12 animated AV presets, and SVG, PNG, and Lua export.

Open `offline/index.html` in a current desktop browser. The file includes the English studio, 12 animated AV presets and the Lucide library. It works offline and can be moved to a Windows PC running Q-SYS Designer. The browser saves **My Icons** locally. Keep the file at the same path to continue editing those icons.

Choose an icon, set a palette, adjust the stroke and export size, and use the position slider or play controls to preview it. **New Icon** lets you draw with a freehand pen, line, rectangle and circle. **Import SVG** accepts simple vector paths and shapes with solid fills and strokes and remaps their colors to the Primary and Accent roles. You can also use **Animate a Copy** on a Lucide icon. Motion presets include Rotate, Pulse and Slide. The Keyframes option lets you set the translation, rotation, scale and opacity at the start and end.

## Install an icon in a UCI

### Still images

1. In the studio, set the slider to the frame you want and export **SVG** or **PNG**.
2. Drag the file onto the UCI canvas or select **Icon → Custom** in the control’s graphic properties. Both formats export a transparent background. [Q-SYS UCI Customization](https://help.qsys.com/Content/Schematic_Library/uci_customization.htm)

### Dynamic icons

1. Choose the animation mode in the studio and select **Download Q-SYS Lua**. The first lines of the script list the required control names.
2. In Q-SYS Designer, add a **Text Controller**. Create a **Button** with the **Toggle** push action named `Icon`, leave its control pin at **None**, and drag that button to the UCI. [Q-SYS Text Controller](https://help.qsys.com/Content/Schematic_Library/device_controller_script.htm)
3. Add the controls for the selected mode.

   | Mode | Additional controls | Result |
   | --- | --- | --- |
   | Static | — | Shows the exported frame and can receive palette changes. |
   | Follow position | `Level` as a **Knob**, units **Position**, pin **Input** | Maps a 0–1 value to 21 frames. For **Blinds**, 0 is closed and 1 is open. For **Lighting**, 0 is off and 1 is full brightness. |
   | Transition to value | `Level` as a **Knob**, units **Position**, pin **Input** | Interpolates the visual position toward the incoming value. The configured duration covers a full 0–1 move. A shorter move takes proportionally less time. |
   | Loop while active | `Active` as a **Toggle** button, pin **Input** | Loops while true. The Loading icon hides when false. A Fan stops at its rest frame. |

4. Optionally add **Text Boxes** named `PrimaryColor` and `AccentColor`. Use `#RRGGBB` to update the SVG palette at runtime. Blank values use the exported palette. The second color affects artwork drawn with the Accent role.
5. Paste the downloaded Lua into the Text Controller script editor. Check the UCI in **Emulate**, then test on the target touch panel or UCI Viewer with the design’s actual feedback. The script assigns a Base64 SVG to the button using Q-SYS’s documented legend format. Timer-driven animations use a 100 ms tick. [Q-SYS EzSVG](https://help.qsys.com/Content/Control_Scripting/Using_Lua_in_Q-Sys/EzSVG.htm) · [Q-SYS Timer](https://help.qsys.com/Content/Control_Scripting/Using_Lua_in_Q-Sys/Timer.htm)

Use **Follow position** when the equipment reports an actual position. A designer can use **Transition to value** to illustrate movement between known states. That transition follows visual timing, so use the device’s own end-state feedback to confirm that movement has completed. For a percent signal, map it to 0–1, and invert the mapping if the driver reports percentage closed. The script handles presentation. The equipment keeps receiving commands through its existing Q-SYS controls.

## Development

Use Node.js 22 and install with `npm ci`. Run `npm run dev` to edit or `npm run build` to rebuild the single offline file. The third-party artwork notice appears in [LUCIDE-LICENSE.txt](LUCIDE-LICENSE.txt).

## License

The original software is licensed under the [GNU General Public License v3.0 only](LICENSE). See [NOTICE](NOTICE) for development attribution. When redistributing a version, preserve the notices and provide its corresponding source under GPLv3.

The Lucide and Feather artwork keeps its original ISC or MIT notice. See [LUCIDE-LICENSE.txt](LUCIDE-LICENSE.txt) and [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt) for bundled artwork and runtime licenses. The offline HTML includes these notices and the project license.
