
import { Order_Status, Payment_Gateway, Payment_Status } from "../../../generated/prisma/enums";
import { OrderWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma";
import { IGetAllOrQueryOrderPayload } from "./order.interface";

type CreateOrderPayloadType = {
    user_id: string;
    cart_id?: string;

    name: string;
    phone: string;
    division: string;
    district: string;
    thana: string;
    area: string;
    street?: string;
    postal_code?: string;

    orderItems?: {
        meal_id: string,
        quantity: number,
    },
    cartItems?: {
        meal_id: string,
        quantity: number,
    }[],
}

const getAllOrdersFromDB = async () => {
    const result = await prisma.order.findMany({
        orderBy: {
            created_at: "desc"
        },
        include: {
            cart: true,
            user: true,
            orderItems: true,
        }
    });
    return result;
}

const getPoriderOrdersFromDB = async (providerId: string) => {
    const orders = await prisma.order.findMany({
        where: {
            orderItems: {
                some: {
                    meal: {
                        provider_id: providerId
                    }
                }
            }
        },
        include: {
            cart: true,
            orderItems: {
                include: {
                    meal: true,
                }
            },
            user: true,
        }
    });

    return orders;
}

const getAllOrQueryUserOrdersFromDB = async (userId: string, payload: IGetAllOrQueryOrderPayload) => {
    const {
        search,
        page,
        limit,
        skip,
        sort_by,
        sort_order,
        order_status,
        payment_status,
        payment_gateway,
    } = payload;

    const userData = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true },
    });

    if (userData?.id !== userId) {
        return { message: "this user is not valid" };
    }

    const addCondition: OrderWhereInput[] = [];

    // search filter
    if (search) {
        addCondition.push({
            OR: [
                { name: { contains: search, mode: "insensitive" } },
                { phone: { contains: search, mode: "insensitive" } },
                { transaction_id: { contains: search, mode: "insensitive" } },
                {
                    orderItems: {
                        some: {
                            meal: {
                                title: { contains: search, mode: "insensitive" },
                            },
                        },
                    },
                },
            ],
        });
    }

    // status filters
    if (order_status) addCondition.push({ order_status: order_status as Order_Status });
    if (payment_status) addCondition.push({ payment_status: payment_status as Payment_Status });
    if (payment_gateway) addCondition.push({ payment_gateway: payment_gateway as Payment_Gateway });

    const where: OrderWhereInput = {
        user_id: userId,
        AND: addCondition,
    };

    const result = await prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
            [sort_by]: sort_order,
        },
        include: {
            orderItems: {
                include: {
                    meal: true,
                },
            },
        },
    });

    const totalOrders = await prisma.order.count({ where });

    return {
        data: result,
        pagination: {
            page: page,
            limit: limit,
            total: totalOrders,
            totalPage: Math.ceil(totalOrders / limit),
        },
    };
};

const getOrderDetailsFromDB = async (order_id: string) => {
    const result = await prisma.order.findUnique({
        where: {
            id: order_id
        },
        include: {
            orderItems: true,
            user: true,
        }
    });
    return result;
}

const createOrderInDB = async (payload: CreateOrderPayloadType) => {
    console.log('payload order data', payload);
    // find user
    const userData = await prisma.user.findUnique({
        where: { id: payload.user_id },
        select: { id: true },
    });
    // check if user is valid or not
    if (!userData?.id) {
        return { message: "User not found to create order" };
    }

    let meal: any = {};
    let total_price = 0;

    if (payload?.orderItems?.meal_id) {
        meal = await prisma.meal.findUnique({
            where: {
                id: payload.orderItems.meal_id,
            }
        });
        total_price = Number(meal?.price) * Number(payload.orderItems.quantity);
    }

    let meals: any = [];

    if (payload?.cartItems?.length) {
        // find meals data
        meals = await prisma.meal.findMany({
            where: {
                id: {
                    in: payload.cartItems.map(item => item.meal_id),
                }
            }
        });
        // total price calculation by quantity

        payload.cartItems.forEach(item => {
            const meal = meals.find((m: any) => m.id === item.meal_id);
            if (meal?.id) {
                total_price = total_price + (Number(meal.price) * Number(item.quantity));
            }
        });
    }


    // create order and orderItems by transaction
    const result = prisma.$transaction(async (tx) => {
        // create order
        const order = await tx.order.create({
            data: {
                user_id: payload.user_id,
                name: payload.name,
                phone: payload.phone,
                division: payload.division,
                district: payload.district,
                thana: payload.thana,
                area: payload.area,
                street: payload.street || "",
                postal_code: payload.postal_code || "",
                total_price: total_price,
            }
        });

        // single meal order
        if (payload?.orderItems?.meal_id) {

            // create order item
            const orderItemData = {
                order_id: order?.id,
                meal_id: meal?.id,
                quantity: Number(payload?.orderItems.quantity),
            }
            // create order items
            await tx.orderItem.create({
                data: orderItemData
            });
            // update meal stock to decrease
            await tx.meal.update({
                where: {
                    id: meal?.id,
                },
                data: {
                    stock: {
                        decrement: payload?.orderItems?.quantity,
                    },
                }
            });
        }

        // cart meal order
        if (payload?.cartItems?.length) {

            // order items array
            const cartItemData = payload.cartItems.map(item => (
                {
                    order_id: order?.id,
                    meal_id: item?.meal_id,
                    quantity: Number(item?.quantity),
                }
            ));
            // create order items
            await tx.orderItem.createMany({
                data: cartItemData,
            });
            // update meals stock to decrease
            for (const item of payload.cartItems) {
                await tx.meal.update({
                    where: {
                        id: item.meal_id
                    },
                    data: {
                        stock: {
                            decrement: item.quantity,
                        }
                    }
                })
            };
        }


        return order;
    });

    return result;
}

const updateOrderStatusInDB = async ({ order_id, provider_id, order_status }: { order_id: string, provider_id: string, order_status: Order_Status }) => {
    const userData = await prisma.user.findUnique({
        where: {
            id: provider_id,
        }
    });

    if (userData?.role !== "PROVIDER" && !userData?.id) {
        return { message: "provider/creator is not valid to update order status" };
    }

    const result = await prisma.order.update({
        where: {
            id: order_id,
        },
        data: {
            order_status: order_status,
        }
    });

    return result;
}

const updateUserPendingOrderStatusInDB = async (orderId: string, orderStatus: Order_Status) => {
    const result = await prisma.order.update({
        where: {
            id: orderId,
        },
        data: {
            order_status: orderStatus
        }
    });

    return result;
}

export const orderService = {
    getAllOrdersFromDB,
    getAllOrQueryUserOrdersFromDB,
    getPoriderOrdersFromDB,
    getOrderDetailsFromDB,
    createOrderInDB,
    updateOrderStatusInDB,
    updateUserPendingOrderStatusInDB,
};