# Package Extractor Enchanced

A fork of [peraperavrc/package-extractor](https://github.com/peraperavrc/package-extractor) that also opens Unity packages larger than 2 GB.

## How to Use

This tool allows you to easily inspect the contents of Unity packages directly in your browser. Packages are not uploaded anywhere.

1. Download this repository and open `index.html` in your browser. There is nothing to install or build.
2. Drag and drop a Unity package file (.unitypackage) into the browser, or click the drop area to choose one.
3. Save single files from the list, or download a selection, a category or everything as a ZIP.

## Changes in This Fork

- Packages are unpacked as a stream instead of being read into memory at once, so they can be larger than 2 GB.
- ZIP files can be larger than 4 GB (ZIP64).
- Progress is shown while unpacking and creating a ZIP, and error messages include the cause.
- Without "Keep folder structure", files that share a name are numbered in the ZIP, for example `a (2).png`, instead of overwriting each other.
- The fflate library is no longer needed.

## Large Packages

- Unpacked data is kept in the browser's temporary storage, so make sure there is enough free disk space.
- Use a normal window. In incognito mode Chrome cannot move temporary data to disk, so large packages may fail.

## Browser Support

Chrome and Edge 80+, Firefox 113+, Safari 16.4+. Large packages have been tested in Chrome.

## Reference
This project was inspired by and references the following library:

- [unity-package-extract](https://github.com/bengreenier-archive/unity-package-extract) by bengreenier
