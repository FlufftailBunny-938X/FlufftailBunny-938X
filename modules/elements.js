(async function() {
  var registry = new Map();
  class HTMLRegisteredElement extends HTMLElement
  {
    constructor()
    {
      super();
      registry.set(this, {});
    }
  };

  class RegisteredObject
  {
    constructor()
    {
      registry.set(this, {});
    }
  };

  // A storage unit
  class StorageUnit extends RegisteredObject
  {
    // Creates a Far Pointer address for
    // a 16-bit system given a segment
    // address and an offset
    static mk_fp(seg, off)
    {
      if (typeof(seg) != "number") return NaN;
      if (typeof(off) != "number") return NaN;
      seg = Math.floor(seg);
      off = Math.floor(off);
      seg &= 0xFFFF;
      off &= 0xFFFF;
      return (seg << 16) | off;
    }

    // Returns the segment value of a Far
    // Pointer in a 16-bit system
    static fp_seg(fp)
    {
      if (typeof(fp) != "number") return NaN;
      fp = Math.floor(fp);
      return (fp >> 16) & 0xFFFF;
    }

    // Returns the offset of a Far Pointer
    // value in a 16-bit system
    static fp_off(fp)
    {
      if (typeof(fp) != "number") return NaN;
      fp = Math.floor(fp);
      return fp & 0xFFFF;
    }

    // Constructor
    constructor()
    {
      super();
      var md = registry.get(this);
      var ab = new SharedArrayBuffer(mk_fp(0x100, 0x00));
      md.buffer = ab;
    }

    // Returns a slice at a given offset
    get_slice(offset, size)
    {
      if (typeof(offset) != "number") return null;
      if (typeof(size) != "number") return null;
      offset = Math.floor(offset);
      size = Math.floor(size);
      size = Math.max(size, 0);
      var offset1 = offset;
      var offset2 = offset1 + size;
      var md = registry.get(this);
      var ab = md.buffer;
      if (offset1 < 0 || offset2 > ab.byteLength)
        return null;
      return ab.slice(offset1, offset2);
    }

    // Place a slice of data directly into
    // the internal buffer
    put_slice(offset, data)
    {
      if (typeof(offset) != "number") return false;
      if (!data instanceof ArrayBuffer) return false;
      var size = data.byteLength;
      offset = Math.floor(offset);
      var offset1 = offset;
      var offset2 = offset1 + size;
      var md = registry.get(this);
      var ab = md.buffer;
      if (offset1 < 0 || offset2 > ab.byteLength)
        return false;
      ab.set(data, offset1);
      return true;
    }

    // A memory buffer
    get memory()
    {
      var md = registry.get(this);
      var ab = md.buffer;
      return ab
    }
    set memory(v)
    {
      if (!v instanceof ArrayBuffer) return;
      var md = registry.get(this);
      var ab = md.buffer;
      var tsize = Math.min(v.byteLength, ab.byteLength);
      var copy = v.slice(tsize);
      ab.set(copy, 0);
    }

    // Returns the string from an internal buffer
    get_string(offset, size)
    {
      if (typeof(offset) != "number") return "";
      if (typeof(size) != "number") return "";
      offset = Math.floor(offset);
      size = Math.floor(size);
      size = Math.max(size, 0);
      var offset1 = offset;
      var offset2 = offset1 + size;
      var md = registry.get(this);
      var ab = md.buffer;
      if (offset1 < 0 || offset2 > ab.byteLength)
        return "";
      
      // Get a zero-terminated string
      var slice = ab.slice(offset1, offset2);
      return String.fromCharCode(slice);
    }

    // Stores a UTF8 string value
    put_string(offset, size, str)
    {
      if (typeof(offset) != "number") return false;
      if (typeof(size) != "number") return false;
      if (!str instanceof String) return false;
      offset = Math.floor(offset);
      size = Math.floor(size);
      if (size <= 0) return false;
      var offset1 = offset;
      var offset2 = offset1 + size;
      var md = registry.get(this);
      var ab = md.buffer;
      if (offset1 < 0 || offset2 > ab.byteLength)
        return false;
      
      // Overwrite the string LValue
      var chars = Array.from(str).map((v)=>v.charCodeAt(0));
      chars = Uint8Array.from(chars);
      var ab = chars.buffer;
      var copy = new ArrayBuffer(size);
      var slice = ab.slice(Math.min(ab.byteLength, size));
      copy.set(slice, 0);
      return this.put_slice(offset1, copy);
    }
  };

  // Can be used for storing user data locally
  class LocalUser extends StorageUnit
  {
    constructor()
    {
      super();
    }

    // Returns a promise that resolves when
    // the data is loaded.
    async load()
    {
      try {
        var directory = await navigator.storage.getDirectory();
        var fh = directory.getFileHandle("main.bin");
        var file = await fh.getFile();
        var ab = await file.arrayBuffer();
        this.memory = ab;
      }
      catch (err)
      {
        return err;
      }
      return null;
    }

    // Returns an async promise that resolves
    // when the data is saved
    async save()
    {
      try
      {
        var dir = await navigator.storage.getDirectory();
        var fh = directory.getFileHandle("main.bin", {create: true});
        var wr = await fh.createWritable();
        await wr.write(this.memory);
        wr.close();
      }
      catch (err)
      {
        return err;
      }
    }
    
    get state()
    {
      var dv = new DataView(this.memory);
      return dv.getUint8(0);
    }
    set state(v)
    {
      if (typeof(v) == "number")
      {
        var dv = new DataView(this.memory);
        dv.setUint8(0, v);
      }
    }

    async getKey()
    {
      var dv = new DataView(this.memory);
      var pkey = dv.getUint8(1);
      if ((pkey & 0x1) == 0)
      {
        pkey |= 0x1;
        dv.setUint8(1, pkey);

        // Generate a new key and store it into
        // the buffer
        var key = await crypto.subtle.generateKey({
          name: "HMAC",
          hash: "SHA-512",
          length: 1024
        }, true, ["sign", "verify"]);
        var rawdata = await crypto.subtle.exportKey("raw", key, ["sign", "verify"]);
        this.put_slice(32, rawdata);
        return key;
      }

      // Load the same key from an existing state
      var rawdata = this.get_slice(16, 128);
      var key = await crypto.subtle.importKey("raw", rawdata, {
        name: "HMAC",
        hash: "SHA-512",
        length: 1024
      })
      return key;
    }

    // A unique ID that is stored the first
    // time.
    get randomID()
    {
      var id = this.get_string(200, 50);
      if (id == "")
      {
        id = crypto.randomUUID();
        this.put_string(200, 50);
      }
      return id;
    }

    // A set of boolean flags
    get flags()
    {
      var dv = new DataView(this.memory);
      return dv.getUint16(260);
    }
    set flags(v)
    {
      if (typeof(v) == "number")
      {
        var dv = new DataView(this.memory);
        dv.setUint8(260, v);
      }
    }
  };
})(); // Async run program
