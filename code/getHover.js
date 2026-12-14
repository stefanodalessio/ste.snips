inlets = 1;
outlets = 1;

// builds the hierarchy prefix, e.g. "video::pixVideoLoop::"
function prefix() {
    const parts = [];
    let p = this.patcher;
    while (p && p.box) {
        // scripting name of the box holding this patcher, else the patcher's own name
        parts.unshift(p.box.varname || p.name);
        p = p.parentpatcher;
    }
    return parts.length ? parts.join("::") + "::" : "";
}

// receives "n <name> [value ...]" from [prepend n], uses only the name
function n(name) {
    outlet(0, prefix() + name);
}

// bang = post the current prefix to the Max window (for checking)
function bang() {
    post("prefix: " + prefix() + "\n");
}