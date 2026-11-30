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
  };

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
    async notification()
    {
      var map = reg_map[this];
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
  class HTMLFrameElement extends HTMLMappedElement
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
  customElements.define("panel", HTMLFrameElement);
})(); // Async run program
