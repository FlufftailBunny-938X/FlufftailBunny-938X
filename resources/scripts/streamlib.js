(async function(){
    var object_handle_map = {};
    // Secure map for storing object data

    class MMObjectMetadata {
        constructor()
        {
            object_handle_map[this] = {};
                // Createe empty object metadata
        }
    };

    class MMStorageBuffer extends MMObjectMetadata
    {
        constructor()
        {
            super();
            var map = object_handle_map[this];
            var ab = new ArrayBuffer(65536);
            map.ab = ab;
            var dv = new DataView(ab);

            // Generate random bytes
            for (var i=0; i<65536; i++)
            {
                var rnd = Math.random(0, 255);
                dv.setUint8(i, rnd);
            }
        }
    };
})();