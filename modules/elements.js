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
      
      // Create a UTF8 array
      var codes = new Uint8Array(size);
      var len = str.length;
      len = Math.min(len, size);

      // Convert the string's contents into a UTF8 code pattern
      for (var i=0; i<len; i++)
      {
        var code = str.charCodeAt(i) & 0xFF;
        codes[i] = code;
      }
      var buff = new ArrayBuffer(codes);
      ab.set(offset1, buff);
      return true;
    }
  };

  class LocalUser extends StorageUnit
  {
    // Enumerates account age
    static AgeGroup = {
      AG_UNDER_13: 0,
      AG_13_TO_16: 1,
      AG_16_TO_18: 2,
      AG_ABOVE_18: 3
    };

    // Account gender
    static Gender = {
      GENDER_UNSPECIFIED: 0,
      GENDER_MALE: 1,
      GENDER_FEMALE: 2,
      GENDER_NON_BINARY: 3
    };

    // Reason account may be blacklisted
    static AccountBlacklistReason = {
      ABL_NONE: 0,
      ABL_SPAM: 1,
      ABL_SAFEtY: 2,
      ABL_MISC: 3
    };

    // Collection of flags
    static Flags = {

      // Enable this flag if the user account
      // has WebAssembly application turned
      // on
      ACF_WASM_ENGINE_ALLOWED: 0x0001,
      
      // Enable if the user has opted into
      // data collection for platforms such
      // as Stoat or Discord.
      ACF_DATA_WEBHOOK_OPT_IN: 0x0002,

      // Enable if the user's preferences
      // indicate dark mode
      ACF_DARK_MODE: 0x0004,

      // Enable if the user has Large Icons
      // enabled.
      ACF_LARGE_ICONS: 0x0008,

      // Set if the Web App has fully
      // installed the 16-bit module.
      ACF_IMOD_INSTALLED: 0x0010

    };

    // Constructor
    constructor()
    {
      super();
      this.username = "Annonymous";
      this.display_name = "Annonymous";
    }

    // The account username
    get username()
    {
      return this.get_string(0, 16);
    }
    set username(username)
    {
      this.set_string(0, 16, username);
    }

    // The display name
    get display_name()
    {
      return this.get_string(16, 48);
    }
    set display_name(name)
    {
      this.set_string(16, 48, name);)
    }

    // A single byte to determine the
    // account restrictions
    get restriction_byte()
    {
      var mem = new DataView(this.memory);
      return mem.getUint8(64);
    }
    set restriction_byte(v)
    {
      if (typeof(v) != "number") return;
      v = Math.floor(v) & 0xFF;
      var mem = new DataView(this.memory);
      mem.setUint8(64, v);
    }

    // Flags
    get flags()
    {
      var mem = new DataView(this.memory);
      return mem.getUint16(65);
    }
    set flags(v)
    {
      var mem = new DataView(this.memory);
      mem.setUint16(65, v);
    }
  };
})(); // Async run program
