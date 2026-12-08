import { ProductoModel } from '../models/productoModel.js';
import { CategoriaModel } from '../models/categoriaModel.js';
import { unlink } from 'node:fs/promises';


export class ProductoController {
    static async listarCatalogo(req,res){

            const { nombre,categoria_id } = req.query
            let categoriaId = undefined

            if(categoria_id !== undefined && categoria_id !== ''){
                categoriaId = Number(categoria_id);

            if (!Number.isInteger(categoriaId) || categoriaId < 1) {
                return res.status(400).json({ mensaje: "La categoría debe ser un número entero mayor o igual a 1" });
                }
            }

            const productos = await ProductoModel.listarProductos({
                nombre,
                categoria_id: categoriaId,
                soloActivos: true,
            });
            return res.status(200).json({ productos });
        }
    
    
    static async listarTodos(req, res) {
            const { nombre, categoria_id } = req.query
            let categoriaId = undefined

            if (categoria_id !== undefined && categoria_id !== '') {
                categoriaId = Number(categoria_id)
            
                if (!Number.isInteger(categoriaId) || categoriaId < 1) {
                    return res.status(400).json({ mensaje: 'La categoría debe ser un número entero mayor o igual a 1' })
                }
            }
        
            const productos = await ProductoModel.listarProductos({
                nombre,
                categoria_id: categoriaId,
                soloActivos: false
            })
            return res.status(200).json({ productos });
    }

    static async obtenerPorId(req, res) {
            const id = Number(req.params.id)
            if (!Number.isInteger(id)) {
                return res.status(400).json({ mensaje: 'El id no es un número válido' })
            }

            const producto = await ProductoModel.productoPorId(id)
            if (!producto || !producto.estado) {
                return res.status(404).json({ mensaje: 'El producto no existe' })
            }

            return res.status(200).json({ producto });
    }

    static async crearProducto(req, res) {
            const categoria = await CategoriaModel.categoriaPorId(req.body.categoria_id)
            if (!categoria) {
                return res.status(400).json({ mensaje: 'La categoría no existe' })
            }

            const producto = await ProductoModel.crearProducto(req.body)
            return res.status(201).json({
                mensaje: 'Producto creado con éxito',
                producto
            })
    }

    static async actualizarProducto(req, res) {
            const id = Number(req.params.id)
            if (!Number.isInteger(id)) {
                return res.status(400).json({ mensaje: 'El id no es un número válido' })
            }

            const producto = await ProductoModel.productoPorId(id)
            if (!producto) {
                return res.status(404).json({ mensaje: 'El producto no existe' })
            }

            if (req.body.categoria_id !== undefined) {
                const categoria = await CategoriaModel.categoriaPorId(req.body.categoria_id)
                if (!categoria) {
                    return res.status(400).json({ mensaje: 'La categoría no existe' })
                }
            }

            const productoActualizado = await ProductoModel.actualizarProducto(id, req.body)
            return res.status(200).json({
                mensaje: 'Producto actualizado con éxito',
                producto: productoActualizado
            })
    }
    
    static async darDeBajaProducto(req, res) {
            const id = Number(req.params.id)
            if (!Number.isInteger(id)) {
                return res.status(400).json({ mensaje: 'El id no es un número válido' })
            }

            const producto = await ProductoModel.productoPorId(id)
            if (!producto) {
                return res.status(404).json({ mensaje: 'El producto no existe' })
            }

            if (!producto.estado) {
                return res.status(409).json({ mensaje: 'El producto ya estaba dado de baja' })
            }

            await ProductoModel.darDeBajaProducto(id)
            return res.status(200).json({ mensaje: 'Producto dado de baja con éxito' })
    }

    static async reactivarProducto(req, res) {
            const id = Number(req.params.id)
            if (!Number.isInteger(id)) {
                return res.status(400).json({ mensaje: 'El id no es un número válido' })
            }

            const producto = await ProductoModel.productoPorId(id)
            if (!producto) {
                return res.status(404).json({ mensaje: 'El producto no existe' })
            }

            if (producto.estado) {
                return res.status(409).json({ mensaje: 'El producto ya está activo' })
            }

            await ProductoModel.reactivarProducto(id)
            return res.status(200).json({ mensaje: 'Producto reactivado con éxito' })
    }


    /* ESTUDIAR BIEN ESTE METODO */
    static async subirImagen(req, res) {
        // 1. Tiene que venir el archivo
        if (!req.file) {
          return res.status(400).json({ mensaje: 'La imagen es obligatoria' });
        }

        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id < 1) {
          await unlink(req.file.path); // multer ya guardó el archivo: lo borramos
          return res.status(400).json({ mensaje: 'El id del producto no es válido' });
        }
    
        // 2. Validá el id igual que en tus otros métodos (400 si no es un entero válido).
        //    Si no es válido, antes de responder borrá el archivo que multer ya guardó:
        //    await unlink(req.file.path);
    
        // 3. El producto tiene que existir
        const producto = await ProductoModel.productoPorId(id);
        if (!producto) {
          await unlink(req.file.path); // multer ya lo guardó: si no lo borramos, queda un archivo huérfano
          return res.status(404).json({ mensaje: 'Producto no encontrado' });
        }
    
        // 4. Guardar la ruta nueva en la base
        const imagen_url = `/uploads/productos/${req.file.filename}`;
        const actualizado = await ProductoModel.actualizarProducto(id, { imagen_url });
    
        // 5. Si tenía una foto subida antes, borrarla del disco
        if (producto.imagen_url?.startsWith('/uploads/productos/')) {
          try {
            await unlink(`.${producto.imagen_url}`);
          } catch (err) {
            if (err.code !== 'ENOENT') throw err; // si ya no existía, no pasa nada (igual que en galería)
          }
        }
    
        res.json({ mensaje: 'Imagen del producto actualizada con éxito', producto: actualizado });
}


}

    


    


