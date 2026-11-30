(async function() {
  var reg_map = {}

  class HTMLMappedElement extends HTMLElement
  {
    constructor()
    {
      super();
      reg_map[this] = {}
    }
  };

  // Abstract raw object type
  class AbstractObject
  {
      constructor()
      {
        reg_map[this] = {}
      }
      // Dispose function
      [Symbol.dispose]()
      {
        delete reg_map[this];
      }
  };

  class SystemResourceObject extends AbstractObject
  {
    constructor()
    {
      super();
      var map = reg_map[this];
      map.buff = new ArrayBuffer(32);
      map.dispose = false;
    }
    async [Symbol.asyncDispose]()
    {
      super();
      var map = reg_map[this];
      map.dispose = true;
      delete map.buff;
    }
  };

  // Profile details
  class ProfileDetails extends AbstractObject
  {
    constructor()
    {
      super();
      var map = reg_map[this] || {};
      map.username = "";
      map.display_name = "";
      map.bio = "";
    }
    get username()
    {
      var map = reg_map[this] || {};
      return map.username;
    }
    get display_name()
    {
      var map = reg_map[this] || {};
      return map.display_name;
    }
    get bio()
    {
      var map = reg_map[this] || {};
      return map.bio;
    }
    set username(v)
    {
      if (typeof v == "string")
      {
        var map = reg_map[this] || {};
        map.username = v;
      }
    }
    set display_name(v)
    {
      if (typeof v == "string")
      {
        var map = reg_map[this] || {};
        map.display_name = v;
      }
    }
    set bio(v)
    {
      if (typeof v == "string")
      {
        var map = reg_map[this] || {};
        map.bio = v;
      }
    }
  };

  var ucache = {};

  var _render_list = [];
  // Abstract HTML element for rendering
  class HTMLRenderingObject extends HTMLMappedElement
  {
    constructor()
    {
      super();
      var map = reg_map[this];
      var shadow = this.attachShadow({modfe: "open"});
      var canvas = document.createElement("canvas");
      var slot = document.createElement("slot");
      shadow.appendChild(canvas);
      canvas.appendChild(slot);
      var gl = null;
      var context = null;
      try {
        gl = canvas.getContext("webgl2");
      }
      catch (err)
      {
        try
        {
          context = canvas.getContext("2d");
        }
        catch (err2)
        {
          if ((err2 instanceof Error) && (err instanceof Error))
          {
            shadow.removeChild(canvas);
            canvas.removeChild(slot);
            var msg2 = err2.message;
            var msg = err.message;
            var aggregate = [msg, msg2];
            var ul = document.createElement("ul");
            shadow.appendChild(ul);
            for (var pmsg of aggregate)
            {
              var li = document.createElement("li");
              li.textContent = pmsg;
              ul.appendChild(li);
            }
            var div = document.createElement("div");
            div.style = `
              margin: 0.3cm 0.05cm;
            `;
            shadow.appendChild(div);
            div.appendChild(slot);
          }
        }
      }
      map.canvas = canvas;
      map.gl = gl;
      map.context = context;
      map.valid = (gl !== null) && (context !== null);

      var update_func = function(){
        return;
      };
      map.update = update_func;
      _render_list.append(this);
    }
    async refresh()
    {
      var map = reg_map[this];
      return await map.update();
    }
  };

  // Call timeout function periodically
  // each time.
  var timeout = -1;
  var cb;
  cb = function()
  {
    if (timeout >= 0)
      clearTimeout(timeout);
    timeout = setTimeout(function(){
      for (var rs of _render_list)
      {
        var map = reg_map[rs];
        map.update();
      }
      cb();
    });
  };
  cb();

  // Frame element
  class HTMLWidgetElement extends HTMLMappedElement
  {
    constructor()
    {
      super();
      var shadow = this.attachShadow({mode: "open"});
      var slot = document.createElement("slot");
      var style = document.createElement("style");
      style.textContent = `
        :root {
          padding: 0.2cm;
        }
      `
      shadow.appendChild(style);
      var wrapper = document.createElement("div");
      wrapper.class = "windowframe";
      wrapper.style = `
        position: absolute;
        left: 0%;
        top: 0%;
        width: 100%;
        height: 100%;
        overflow: hidden;
      `;
      shadow.appendChild(wrapper);
      var caption = document.createelement("div");
      caption.style = `
        position: absolute;
        left: 0%;
        top: 0%;
        width: 100%;
        height: calc((14pt) + (8px));
        padding: 8px;
        font: 12pt sans-serif;
        text-align: center;
        color: #242F30;
      `;
      caption.class = "captionframe";
      wrapper.appendChild(caption);
      var body = document.createElement("div");
      body.style = `
        position: absolute;
        left: 2px;
        top: calc((10px) + (14pt));
        width: calc((100%) - (4px));
        height: calc((100%) - (14pt) - (20px));
        background-color: #FFFFFF;
        border: 2pt inset #626262;
        overflow: hidden;
      `;
      body.class = "windowclient";
      wrapper.appendChild(body);
      slot.appendChild(wrapper);
    }
  };
  customElements.define("panel", HTMLWidgetElement);
})(); // Async run program
