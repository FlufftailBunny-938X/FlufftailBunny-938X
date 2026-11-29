await (async function() {
  var reg_map = {}

  class HTMLMappedElement extends HTMLElement
  {
    constructor()
    {
      super();
      reg_map[this] = {}
    }
  };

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
