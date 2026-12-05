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
      this.put_slice(offset1, copy)
    }
  };

  class LocalUser extends StorageUnit
  {
    constructor()
    {
      super();
    }
    get api_key()
    {
      return this.get_string(0, 32);
    }
    set api_key(v)
    {
      if (typeof(v) != "string") return;
      this.put_string(0, 32, v);
    }
    get username()
    {
      return this.get_string(32, 16);
    }
    set username(v)
    {
      this.put_string(32, 16, v);
    }

    get position()
    {
      var dv = new DataView(this.memory);
      return dv.getBigInt64(48);
    }
    set position(v)
    {
      if (typeof(v) != "bigint") return;
      var dv = new DataView(this.memory);
      dv.setBigInt64(48, v);
    }
  };
})(); // Async run program
