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

  class ServiceStream extends AbstractObject
  {
    constructor()
    {
      super();
      var map = reg_map[this] || {};
      reg_map[this] = map;

      // Begin loading promise
      var promise = (async function(){
        var stream = await navigator.mediaDevices.getDisplayMedia({video: true, audio: true});
        map.stream = stream;
        map.ready = false;
        map.on_ready = new Set();
        map.on_closed = new Set()

        // Wait for user input
        var video = [];
        var audio = [];
        await Promise.all([
          await (async function(){
            video = await stream.getVideoTracks();
          })(),
          await (async function(){
            audio = await stream.getAudioTracks();
          })()
        ]);
        map.video = video;
        map.audio = audio;

        // On notify for stream
        for (var vttrack of video)
        {
          vttrack.onended = async function(){
            await this.close();
          };
        }
        for (var atrack of audio)
        {
          atrack.onended = async function(){
            await this.close();
          };
        }
        var promlist = [];
        for (var callback of map.on_ready.entries())
        {
          if (callback instanceof Function)
          {
            promlist.push(callback);
          }
        }
        map.ready = true;
        await Promise.all(promlist);
      })().catch(function(err){
        console.warn(err);
      });
      map.promise = promise;
    }
    async [Symbol.asyncDispose]()
    {
      // Wrapper for close method
      await this.close();
    }

    // Called whenever the stream ends
    async close()
    {
      var map = reg_map[this] || {};

      // Wait for promise
      var promise = map.promise;
      if (!promise instanceof Promise) return;
      await promise;

      // Ignore if already closed
      if (!map.ready) return;
      if (!"video" in map) return;
      if (!"audio" in map) return;
      if (!"stream" in map) return;

      // Begin closing stream
      var stream = map.stream;
      var video = map.video;
      var audio = map.audio;
      var coll = [];
      var on_close = map.on_closed;
      for (var a of on_close)
      {
        if (a instanceof Function)
        {
          coll.push(a);
        }
      }
      var promise = Promise.all(coll);
      await promise;
      stream.close();

      // Indicate "closed" status
      delete map.stream;
      delete map.video;
      delete map.audio;
      delete map.promise;
      map.ready = false;
    }

    // A property that returns a Promise
    // which resolves to a video object.
    get video()
    {
      var map = reg_map[this];
      if (!map.ready) return null;
      if (!"stream" in map) return null;
      if (!"promise" in map) return null;
      return (async function(){
        await map.promise;
        var stream = map.stream;
        if (stream !== null)
        {
          var video = document.createElement("video");
          video.stream = stream;
          var p1 = new Promise(async (resolve, reject)=>{
            video.onload = function(){
              resolve();
            }
            video.onerror = function(){
              reject(WebTransportError("Unable to load stream"));
            }
          });
          var p2 = video.play();
          await Promise.all([p1, p2]);
          return video;
        }
      });
    }
  };

  class DynamicHandle extends AbstractObject
  {
    constructor()
    {
      super();
      var map = reg_map[this];
      map.events = new Map();
    }
    bind(name, func)
    {
      if (!(typeof name == "string")) return;
      if (!func instanceof Function) return;
      var map = reg_map[this];
      var evh = map.events;

      if (!evh.has(name))
      {
        evh.set(name, new Set());
      }

      var set = evh.get(name);
      if (set.has(func)) return;
      set.add(func);
    }

    // Calls all event callbacks at once,
    // returning an object mapping the
    // functions to their respective values.
    async fire(name, ...f)
    {
      var map = reg_map[this];
      var ev = map.events;
      if (!ev.has(name)) return;
      var coll = {};
      var list = [];
      for (var ent in ev.entries().toArray())
      {
        var pfunc = (async function(){
          var result = ent.call(this, ...f);
          coll[ent] = result;
        })();
        list.push(pfunc);
      }
      await Promise.all(list);
      return coll;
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
